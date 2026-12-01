import {newCard,fold,safeUrl,cardSchema,type Card} from './card-contract'
import {BusinessCardParser} from './parser'
import {parseVcf} from './contact-bridge'
import {parsePhoneNumberFromString} from 'libphonenumber-js'

export const textLimit=128*1024
export type Draft={card:Card;source:string;warnings:string[]}
export type CaptureResult={kind:'vcard'|'mecard'|'phone'|'email'|'url'|'text'|'unsupported';drafts:Draft[];url?:string}
const emails=/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi
const phones=/(?:\+|00)?\d[\d ().-]{6,}\d(?:\s*(?:ext\.?|dahili|x)\s*\d{1,8})?/gi
const urls=/(?:https?:\/\/|www\.)[^\s<>,;]+/gi
const bounded=(s:string)=>{if(new TextEncoder().encode(s).length>textLimit)throw new Error('size');return s.replace(/^\uFEFF/,'')}
const fresh=(source:'qr'|'text')=>({...newCard(),importSource:source,needsReview:true})
function draft(card:Card,source:string,warnings:string[]=[]):Draft{return {card:cardSchema.parse(card),source,warnings}}
const clean=(s:string)=>s.trim().slice(0,1500)
const unique=(s:string[])=>[...new Set(s)].slice(0,100)
const validPhone=(s:string)=>{const p=parsePhoneNumberFromString(s.replace(/^00/,'+').replace(/\s+dahili\s+/i,' ext '),'TR');return p?.isPossible()?p.number+(p.ext?' ext '+p.ext:''):undefined}
function contactBlock(source:string,kind:'qr'|'text'):Draft|undefined{
 const card=fresh(kind)
 const lines=source.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)
 const useful=lines.filter(l=>! /^(?:saygilarimla|best regards|kind regards|regards|gizlilik|confidentiality|disclaimer|please consider|bu e-posta|this email|this message)/.test(fold(l)))
 // Reuse the OCR classifier only for recognizable titles, organizations and addresses; never copy inferred name or OCR confidence.
 const parsed=new BusinessCardParser().parse({text:useful.join('\n'),confidence:100,lines:useful.map(text=>({text,confidence:100}))})
 Object.assign(card,{company:parsed.company,jobTitle:parsed.jobTitle,department:parsed.department,addresses:parsed.addresses})
 for(const line of useful){
  const match=line.match(/^([^:]{1,30}):\s*(.+)$/)
  if(match){const k=fold(match[1]),v=clean(match[2])
   if(/^(ad soyad|name|full name|isim|ad)$/.test(k))card.fullName=v
   else if(/^(sirket|firma|company|organization|kurum)$/.test(k))card.company=v
   else if(/^(unvan|title|job title|pozisyon)$/.test(k))card.jobTitle=v
   else if(/^(departman|department|birim)$/.test(k))card.department=v
   else if(/^(adres|address)$/.test(k))card.addresses=[{street:v,city:'',country:'',postalCode:''}]
   else if(/^(soyad|surname|last name)$/.test(k))card.lastName=v
   else if(/^(first name|adi)$/.test(k))card.firstName=v
  }
  card.emailAddresses=unique([...card.emailAddresses,...(line.match(emails)??[])])
  const without=line.replace(emails,'').replace(urls,'')
  for(const m of without.matchAll(phones)){const number=validPhone(m[0]);if(!number)continue
   const prefix=fold(without.slice(0,m.index));const type=/\b(fax|faks|f)\s*:/.test(prefix)?'fax':/\b(mobile|mobil|gsm|cep|m)\s*:/.test(prefix)?'mobile':/\b(tel|phone|office|is|t|p)\s*:/.test(prefix)?'work':'other'
   if(!card.phoneNumbers.some(p=>p.number===number)&&card.phoneNumbers.length<100)card.phoneNumbers.push({number,kind:type})
  }
  for(const u of line.match(urls)??[]){const value=clean(u.replace(/[.)]+$/,''));if(!safeUrl(value))continue;const key=/linkedin\.com|instagram\.com|facebook\.com|twitter\.com|x\.com/i.test(value)?'socialLinks':'websites';card[key]=unique([...card[key],value])}
 }
 // A conventional signature header is only a suggestion and always requires review.
 const first=useful[0]??''
 if(!card.fullName&&/^[\p{Lu}][\p{L}'’-]+(?: [\p{Lu}][\p{L}'’-]+){1,3}$/u.test(first)&&!first.includes(':')&&parsed.company!==first&&parsed.jobTitle!==first&&(parsed.company||parsed.jobTitle)){
  card.fullName=first
 }
 if(!card.fullName&&card.firstName&&card.lastName)card.fullName=card.firstName+' '+card.lastName
 if(!card.phoneNumbers.length&&!card.emailAddresses.length&&!card.websites.length&&!card.socialLinks.length)return undefined
 return draft(card,source,['review'])
}
export function textDrafts(input:string,kind:'qr'|'text'='text'):Draft[]{
 const source=bounded(input)
 // Blank line and explicit forwarded-message separators isolate candidate contacts.
 const blocks=source.split(/\n\s*\n|\n(?=(?:Ad Soyad|Name|Full Name|İsim):)|\n(?:-{2,}.*(?:original message|forwarded message|iletilen mesaj).*|From:.*|Kimden:.*)\n/i).filter(s=>s.trim())
 const candidates=blocks.slice(0,100).flatMap(block=>{
  // Repeated signature headers with contact lines are ambiguous without a separator.
  const lines=block.split(/\r?\n/),headers=lines.map((l,i)=>({l:l.trim(),i})).filter(({l})=>/^[\p{Lu}][\p{L}'’-]+(?: [\p{Lu}][\p{L}'’-]+){1,3}$/u.test(l))
  const firstEmail=lines.findIndex(l=>l.includes('@')),lastEmail=lines.findLastIndex(l=>l.includes('@'))
  const cuts=headers.filter(({i})=>firstEmail>=0&&i>firstEmail&&i<lastEmail).map(({i})=>i)
  const bounds=[0,...cuts,lines.length]
  return cuts.length?bounds.slice(0,-1).map((a,i)=>lines.slice(a,bounds[i+1]).join('\n')):[block]
 }).slice(0,100).map(s=>contactBlock(s,kind)).filter((d):d is Draft=>!!d)
 return candidates.slice(0,100)
}
function mecard(source:string):Draft{
 const card=fresh('qr'),warnings:string[]=[]
 const values=source.slice(7).match(/(?:\\.|[^;])+/g)??[]
 for(const field of values){const i=field.indexOf(':');if(i<0)continue;const key=field.slice(0,i).toUpperCase(),v=clean(field.slice(i+1).replace(/\\([;,\\:])/g,'$1'))
  if(key==='N'){const [last,first]=v.split(',');card.fullName=first?first+' '+last:v;card.firstName=first??'';card.lastName=first?last:''}
  else if(key==='TEL'){const n=validPhone(v);if(n&&card.phoneNumbers.length<100)card.phoneNumbers.push({number:n,kind:'other'});else warnings.push('TEL')}
  else if(key==='EMAIL'){if(v.match(emails)?.[0]===v)card.emailAddresses=unique([...card.emailAddresses,v]);else warnings.push('EMAIL')}
  else if(key==='URL'){if(safeUrl(v))card.websites=unique([...card.websites,v]);else warnings.push('URL')}
  else if(key==='ORG')card.company=v
  else if(key==='ADR'&&card.addresses.length<100)card.addresses.push({street:v,city:'',country:'',postalCode:''})
  else if(key==='NOTE')card.notes=v
  else warnings.push(key.slice(0,30))
 }
 return draft(card,source,warnings)
}
export function parseQr(input:string):CaptureResult{
 const source=bounded(input).trim(), unsupported={kind:'unsupported' as const,drafts:[]}
 if(/^BEGIN:VCARD/i.test(source)){const parsed=parseVcf(source);return {kind:'vcard',drafts:parsed.contacts.map(c=>draft({...c.card,importSource:'qr',needsReview:true},c.raw??source,[...c.warnings,...(parsed.invalid?['invalid-vcard']:[])]))}}
 if(/^MECARD:/i.test(source)){const d=mecard(source);return {kind:'mecard',drafts:[d]}}
 if(/^(wifi:|otpauth:|bitcoin:|upi:|ethereum:|javascript:|data:|file:|sms:|smsto:)/i.test(source))return unsupported
 if(/^https?:\/\/\S+$/i.test(source)||/^www\.\S+$/i.test(source)){const url=safeUrl(source);return url?{kind:'url',url,drafts:[draft({...fresh('qr'),websites:[source]},source)]}:unsupported}
 const value=source.replace(/^(tel:|mailto:)/i,'').split('?')[0]
 if(/^(?:\+|00)?[\d ().-]{7,}$/.test(value)){const number=validPhone(value);return number?{kind:'phone',drafts:[draft({...fresh('qr'),phoneNumbers:[{number,kind:'other'}]},source)]}:unsupported}
 if(value.match(emails)?.[0]===value)return {kind:'email',drafts:[draft({...fresh('qr'),emailAddresses:[value]},source)]}
 if(/^[a-z][a-z0-9+.-]*:\/\//i.test(source))return unsupported
 const drafts=textDrafts(source,'qr');return drafts.length?{kind:'text',drafts}:unsupported
}
