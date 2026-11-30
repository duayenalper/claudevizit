import {parsePhoneNumberFromString} from 'libphonenumber-js'
import {fold,normalizedCardName,safeUrl,cardSchema,combine,type Card} from './card-contract'
export const phoneKey=(s:string)=>{const text=s.trim().replace(/^00/,'+');if(!text.startsWith('+'))return undefined;const p=parsePhoneNumberFromString(text);return p?.isValid()?p.number+(p.ext?' ext '+p.ext:''):undefined}
export const emailValid=(s:string)=>/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(s.trim())
const emailKey=(s:string)=>{const [local,...domain]=s.trim().split('@');return local+'@'+domain.join('@').toLowerCase()}
const clean=(s:string)=>s.trim().replace(/\s+/g,' ')
const unique=<T>(items:T[],key:(x:T)=>string)=>[...new Map(items.map(x=>[key(x),x])).values()]
export const normalizationFields=['firstName','lastName','fullName','company','department','jobTitle','phoneNumbers','emailAddresses','websites','socialLinks'] as const
export const identity=(c:Card)=>normalizedCardName(c)||fold(clean(c.company))
export const usable=(c:Card)=>c.phoneNumbers.some(p=>!!phoneKey(p.number))||c.emailAddresses.some(emailValid)||c.websites.some(w=>!!safeUrl(w))
export function standardize(c:Card):Card{
  return {...c,firstName:clean(c.firstName),lastName:clean(c.lastName),fullName:clean(c.fullName),company:clean(c.company),department:clean(c.department),jobTitle:clean(c.jobTitle),
    phoneNumbers:unique(c.phoneNumbers.map(p=>({...p,number:phoneKey(p.number)??p.number.trim()})),p=>p.number+'|'+p.kind),
    emailAddresses:unique(c.emailAddresses.map(e=>e.trim()),emailKey),websites:unique(c.websites.map(w=>w.trim()),w=>w),socialLinks:unique(c.socialLinks.map(w=>w.trim()),w=>w)}
}
export function correctionsOf(c:Card){const next=standardize(c);return normalizationFields.filter(k=>JSON.stringify(c[k])!==JSON.stringify(next[k])).map(k=>({field:k,before:c[k],after:next[k]}))}
export type Candidate={a:Card;b:Card;level:'high'|'possible'|'weak';reasons:string[];key:string}
export function duplicateCandidates(data:Card[],ignored:Set<string>=new Set()){
  const index=new Map<string,Card[]>(),pairs=new Set<string>(),result:Candidate[]=[]
  let crowded=0
  for(const c of data){
    const keys=new Set([...c.phoneNumbers.map(p=>phoneKey(p.number)).filter(Boolean).map(p=>'p:'+p),...c.emailAddresses.filter(emailValid).map(e=>'e:'+emailKey(e)),...(normalizedCardName(c)?['n:'+normalizedCardName(c)]:[])])
    for(const k of keys){const bucket=index.get(k)??[];bucket.push(c);index.set(k,bucket)}
  }
  for(const c of data){const company=fold(clean(c.company));if(company){const key='c:'+company;const bucket=index.get(key)??[];bucket.push(c);index.set(key,bucket)}}
  buckets: for(const bucket of index.values()){
    if(bucket.length>50){crowded++;continue}
    for(let i=0;i<bucket.length;i++)for(let j=i+1;j<bucket.length;j++){
      const [a,b]=[bucket[i],bucket[j]].sort((x,y)=>x.id.localeCompare(y.id))
      const id=a.id+':'+b.id;if(pairs.has(id))continue;if(pairs.size>=50000){crowded++;break buckets}pairs.add(id)
      const name=!!normalizedCardName(a)&&normalizedCardName(a)===normalizedCardName(b)
      const conflict=!!normalizedCardName(a)&&!!normalizedCardName(b)&&!name
      const phone=a.phoneNumbers.some(p=>{const k=phoneKey(p.number);return !!k&&b.phoneNumbers.some(q=>phoneKey(q.number)===k)})
      const email=a.emailAddresses.some(e=>emailValid(e)&&b.emailAddresses.some(f=>emailValid(f)&&emailKey(e)===emailKey(f)))
      const company=!!a.company&&fold(clean(a.company))===fold(clean(b.company))
      const title=!!a.jobTitle&&fold(clean(a.jobTitle))===fold(clean(b.jobTitle))
      const address=a.addresses.some(x=>x.street.trim()&&b.addresses.some(y=>fold(clean(x.street))===fold(clean(y.street))&&fold(clean(x.city))===fold(clean(y.city))))
      const level=!conflict&&name&&(phone||email)?'high':phone||email||name&&company?'possible':'weak'
      const key=JSON.stringify([id,normalizedCardName(a),normalizedCardName(b),a.company,b.company,a.phoneNumbers,b.phoneNumbers,a.emailAddresses,b.emailAddresses])
      if(!ignored.has(key))result.push({a,b,level,reasons:[...(phone?['phone']:[]),...(email?['email']:[]),...(name?['name']:[]),...(company?['company']:[]),...(title?['title']:[]),...(address?['address']:[]),...(conflict?['conflict']:[])],key})
    }
  }
  return {candidates:result,crowded}
}
export const weights={duplicate:35,channel:30,format:20,identity:10,consistency:5}
export function health(data:Card[],ignored?:Set<string>){
  const {candidates,crowded}=duplicateCandidates(data,ignored)
  const issues:Record<string,Card[]>={identity:[],phone:[],email:[],channel:[],format:[],phoneFormat:[],emailFormat:[],webFormat:[],standardPhone:[],duplicatePhone:[],duplicateEmail:[],consistency:[],review:[]}
  let fields=0,valid=0
  for(const c of data){
    const checks=[...c.phoneNumbers.map(p=>!!phoneKey(p.number)),...c.emailAddresses.map(emailValid),...c.websites.map(w=>!!safeUrl(w)),...c.socialLinks.map(w=>!!safeUrl(w))]
    fields+=checks.length;valid+=checks.filter(Boolean).length
    if(!identity(c))issues.identity.push(c)
    if(!c.phoneNumbers.length)issues.phone.push(c)
    if(!c.emailAddresses.length)issues.email.push(c)
    if(!usable(c))issues.channel.push(c)
    if(checks.includes(false))issues.format.push(c)
    if(c.phoneNumbers.some(p=>!phoneKey(p.number)))issues.phoneFormat.push(c)
    if(c.emailAddresses.some(e=>!emailValid(e)))issues.emailFormat.push(c)
    if([...c.websites,...c.socialLinks].some(w=>!safeUrl(w)))issues.webFormat.push(c)
    if(c.phoneNumbers.some(p=>phoneKey(p.number)&&phoneKey(p.number)!==p.number))issues.standardPhone.push(c)
    const phones=c.phoneNumbers.map(p=>phoneKey(p.number)??p.number.trim()).filter(Boolean)
    const emails=c.emailAddresses.map(emailKey)
    if(new Set(phones).size<phones.length)issues.duplicatePhone.push(c)
    if(new Set(emails).size<emails.length)issues.duplicateEmail.push(c)
    if(correctionsOf(c).length>0||new Set(phones).size<phones.length)issues.consistency.push(c)
    if(c.needsReview)issues.review.push(c)
  }
  const used=new Set<string>();let excess=0
  for(const {a,b,level} of candidates)if(level==='high'&&!used.has(a.id)&&!used.has(b.id)){used.add(a.id);used.add(b.id);excess++}
  const ratio=(bad:number)=>data.length?100*(1-bad/data.length):null
  const scores={duplicate:ratio(excess),channel:ratio(issues.channel.length),format:fields?100*valid/fields:null,identity:ratio(issues.identity.length),consistency:ratio(issues.consistency.length)}
  let sum=0,weight=0;for(const k of Object.keys(weights) as (keyof typeof weights)[]){const s=scores[k];if(s!==null){sum+=s*weights[k];weight+=weights[k]}}
  return {score:weight?Math.round(sum/weight):null,scores,issues,candidates,crowded}
}
export const singular=['firstName','lastName','fullName','company','department','jobTitle'] as const
export function mergePlan(a:Card,b:Card,choices:Partial<Record<typeof singular[number],string>>={}){
  const next=combine(a,b,true)
  for(const k of singular)next[k]=choices[k]??a[k]??b[k]
  for(const k of singular)if(!next[k]&&choices[k]===undefined)next[k]=b[k]
  return cardSchema.parse({...standardize(next),photos:[...new Set([...(a.photos??[]),...(b.photos??[])])],sourceType:a.sourceType,scanEngine:a.scanEngine,importSource:a.importSource,isFavorite:a.isFavorite||b.isFavorite,needsReview:a.needsReview||b.needsReview,updatedAt:new Date().toISOString()})
}
