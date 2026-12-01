import { cardSchema, combine, fold, labelOf, newCard, normalizedCardName, type Card } from './card-contract'
import { parsePhoneNumberFromString } from 'libphonenumber-js'
import { vcard, type Format } from './file-contract'
export const bridgeLimits={bytes:50*1024*1024,records:25000,columns:200,field:30000}
export type Contact={card:Card;source:'vcf'|'csv'|'xlsx'|'picker';raw?:string;uid?:string;warnings:string[]}
export type ParsedContacts={contacts:Contact[];invalid:number;total:number}
export type Sheet={name:string;rows:string[][];warnings:string[]}
const unescape=(s:string)=>s.replace(/\\([nN,;\\])/g,(_,c:string)=>c.toLowerCase()==='n'?'\n':c)
function structured(s:string,separator:string){
  const parts:string[]=[];let value='',escaped=false
  for(const c of s){if(escaped){value+='\\'+c;escaped=false}else if(c==='\\')escaped=true;else if(c===separator){parts.push(unescape(value));value=''}else value+=c}
  parts.push(unescape(value+(escaped?'\\':'')));return parts
}
function qp(value:string,charset:string){
  const bytes:number[]=[]
  for(let i=0;i<value.length;i++){
    if(value[i]==='='&&/^[0-9A-F]{2}$/i.test(value.slice(i+1,i+3))){bytes.push(parseInt(value.slice(i+1,i+3),16));i+=2}
    else bytes.push(...new TextEncoder().encode(value[i]))
  }
  return new TextDecoder(charset||'utf-8',{fatal:true}).decode(Uint8Array.from(bytes))
}
function linesOf(text:string){
  const lines:string[]=[]
  for(const line of text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/)){
    const previous=lines.at(-1)
    if(previous&&/ENCODING=QUOTED-PRINTABLE/i.test(previous)&&previous.endsWith('='))lines[lines.length-1]=previous.slice(0,-1)+line.replace(/^[ \t]/,'')
    else if(previous&&/^[ \t]/.test(line))lines[lines.length-1]=previous+line.slice(1)
    else lines.push(line)
  }
  return lines
}
function parseBlock(lines:string[]):Contact|undefined {
  const card={...newCard(),importSource:'vcf' as const},warnings=new Set<string>();let uid:string|undefined,version=''
  const push=(key:'emailAddresses'|'websites'|'socialLinks'|'tags',value:string)=>{if(value&&card[key].length<100&&value.length<=1500)card[key].push(value);else if(value)warnings.add('field-limit')}
  const assign=(key:'firstName'|'lastName'|'fullName'|'company'|'department'|'jobTitle'|'notes',value:string)=>{if(value.length<=(key==='notes'?30000:1500))card[key]=value;else warnings.add('field-limit')}
  for(const line of lines.slice(1,-1)){
    const match=line.match(/^((?:[^:"]|"[^"]*")*):([\s\S]*)$/)
    if(!match){warnings.add('unreadable-property');continue}
    const [,head,raw]=match
    const name=head.split(';')[0].split('.').at(-1)!.toUpperCase()
    let value=raw
    if(/ENCODING=QUOTED-PRINTABLE/i.test(head)){try{value=qp(raw,head.match(/CHARSET="?([^;"]+)/i)?.[1]??'utf-8')}catch{warnings.add('encoding');continue}}
    const decoded=unescape(value)
    switch(name){
      case 'VERSION':version=decoded;break
      case 'FN':assign('fullName',decoded);break
      case 'N':{const [last,first,...other]=structured(value,';');assign('lastName',last??'');assign('firstName',first??'');if(other.some(Boolean))warnings.add('N-extra');break}
      case 'ORG':{const [company,department,...other]=structured(value,';');assign('company',company??'');assign('department',department??'');if(other.some(Boolean))warnings.add('ORG-extra');break}
      case 'TITLE':assign('jobTitle',decoded);break
      case 'ROLE':if(!card.jobTitle)assign('jobTitle',decoded);warnings.add('ROLE');break
      case 'TEL':{const number=decoded.replace(/^tel:/i,'');const kind=/\bCELL\b|\bMOBILE\b/i.test(head)?'mobile':/\bFAX\b/i.test(head)?'fax':/\bWORK\b/i.test(head)?'work':'other';if(number.length<=1500&&card.phoneNumbers.length<100&&number)card.phoneNumbers.push({number,kind});else warnings.add('field-limit');if(/HOME|X-|PREF/i.test(head)||head.includes('.'))warnings.add('phone-label');break}
      case 'EMAIL':push('emailAddresses',decoded);break
      case 'URL':push('websites',decoded);break
      case 'ADR':{const [box,extra,street,city,region,postalCode,country]=structured(value,';');const address={street:[box,extra,street].filter(Boolean).join(', '),city:city??'',country:country??'',postalCode:postalCode??''};if(Object.values(address).every(v=>v.length<=1500)&&card.addresses.length<100)card.addresses.push(address);else warnings.add('field-limit');if(region||head.includes(';'))warnings.add('address-label');break}
      case 'NOTE':assign('notes',decoded);break
      case 'CATEGORIES':structured(value,',').forEach(v=>push('tags',v));break
      case 'UID':uid=decoded.slice(0,1500);warnings.add('UID');break
      default: warnings.add(name.length<=60&&/^[A-Z0-9-]+$/.test(name)?name:'unsupported-property')
    }
  }
  if(!['2.1','3.0','4.0'].includes(version))return undefined
  if(!card.fullName)card.fullName=[card.firstName,card.lastName].filter(Boolean).join(' ')
  if(!labelOf(card)&&!card.emailAddresses.length&&!card.phoneNumbers.length)return undefined
  card.needsReview=!labelOf(card)||!card.emailAddresses.length&&!card.phoneNumbers.length
  return {card:cardSchema.parse(card),source:'vcf',raw:lines.join('\r\n')+'\r\n',uid,warnings:[...warnings]}
}
export function parseVcf(text:string):ParsedContacts{
  const contacts:Contact[]=[];let invalid=0,total=0,block:string[]|undefined
  for(const line of text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/)){
    if(/^BEGIN:VCARD$/i.test(line)){if(block){invalid++;total++}block=[line]}
    else if(/^END:VCARD$/i.test(line)){
      total++;if(total>bridgeLimits.records)throw new Error('record-limit')
      if(block){
        block.push(line)
        try{const contact=parseBlock(linesOf(block.join('\r\n')))
          if(contact){contact.raw=block.join('\r\n')+'\r\n';contacts.push(contact)}else invalid++
        }catch{invalid++}
      }else invalid++
      block=undefined
    }else if(block)block.push(line)
  }
  if(block){total++;invalid++}
  if(!total)throw new Error('invalid-vcf')
  return {contacts,total,invalid}
}
export function parseCsv(text:string):string[][]{
  text=text.replace(/^\uFEFF/,'').replace(/^(?:[ \t]*\r?\n)+/,'')
  const counts=[0,0,0],delimiters=[',',';','\t'];let quoted=false
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"')i++;else quoted=!quoted}else if(!quoted&&c==='\n')break;else if(!quoted&&delimiters.includes(c))counts[delimiters.indexOf(c)]++}
  const sep=delimiters[counts.indexOf(Math.max(...counts))]
  const rows:string[][]=[];let row:string[]=[],cell='',closed=false;quoted=false
  const finishCell=()=>{if(cell.length>bridgeLimits.field||row.length>=bridgeLimits.columns)throw new Error('field-limit');row.push(cell);cell='';closed=false}
  const finishRow=()=>{finishCell();if(row.some(v=>v.trim()))rows.push(row);row=[];if(rows.length>bridgeLimits.records+1)throw new Error('record-limit')}
  for(let i=0;i<text.length;i++){
    const c=text[i]
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c}
    else if(c===sep)finishCell()
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;finishRow()}
    else if(c==='"'&&!cell&&!closed)quoted=true
    else if(closed||c==='"')throw new Error('invalid-csv')
    else cell+=c
    if(cell.length>bridgeLimits.field)throw new Error('field-limit')
  }
  if(quoted)throw new Error('invalid-csv')
  if(cell||row.length||closed)finishRow()
  return rows
}
export const mappingFields=['ignore','firstName','lastName','fullName','company','department','jobTitle','phone','workPhone','mobilePhone','email','website','street','city','country','postalCode','notes','tags'] as const
export type Mapping=typeof mappingFields[number]
const aliases:Record<Exclude<Mapping,'ignore'>,string[]>={
  firstName:['ad','first name','given name'],lastName:['soyad','last name','family name','surname'],fullName:['ad soyad','tam ad','full name','name'],company:['sirket','company','organization'],department:['departman','department'],jobTitle:['unvan','title','job title'],phone:['telefon','phone','tel'],workPhone:['is telefonu','work phone'],mobilePhone:['cep telefonu','mobile','mobile phone'],email:['e-posta','e posta','email','email address'],website:['web','web sitesi','website','url'],street:['adres','address','street'],city:['sehir','city'],country:['ulke','country'],postalCode:['posta kodu','postal code','zip'],notes:['not','notlar','notes'],tags:['etiketler','tags']
}
export function proposeMapping(headers:string[]):Mapping[]{return headers.map(h=>{const normalized=h.split('/').map(s=>fold(s.trim()));return (Object.entries(aliases).find(([,values])=>values.some(v=>normalized.includes(v)))?.[0]??'ignore') as Mapping})}
export function mapRows(rows:string[][],mapping:Mapping[],header:boolean,source:'csv'|'xlsx'):ParsedContacts{
  const contacts:Contact[]=[];let invalid=0
  const data=header?rows.slice(1):rows
  for(const row of data){
    const card={...newCard(),importSource:source},warnings:string[]=[];const address={street:'',city:'',country:'',postalCode:''}
    mapping.forEach((field,i)=>{
      const value=(row[i]??'').trim();if(!value||field==='ignore')return
      if(value.length>(field==='notes'?30000:1500)){warnings.push('field-limit');return}
      if(field==='phone'||field==='workPhone'||field==='mobilePhone'){const own=header&&rows[0]?.[i]==='Telefon / Phone';for(const part of own?value.split(' / '):[value]){const type=part.match(/ \((mobile|work|fax|other)\)$/)?.[1] as Card['phoneNumbers'][number]['kind']|undefined;const number=own?part.replace(/^'(?=[+@=-])/,'').replace(/ \((mobile|work|fax|other)\)$/,''):part;card.phoneNumbers.push({number,kind:type??(field==='workPhone'?'work':field==='mobilePhone'?'mobile':'other')});if(/[eE][+-]?\d+$/.test(number))warnings.push('numeric-phone')}}
      else if(field==='email')card.emailAddresses.push(...(header&&rows[0]?.[i]==='E-posta / Email'?value.split(' / '):[value]))
      else if(field==='website')card.websites.push(value)
      else if(field==='tags')card.tags.push(...value.split(/[,;]/).map(v=>v.trim()).filter(Boolean))
      else if(field==='street'||field==='city'||field==='country'||field==='postalCode')address[field]=value
      else card[field]=value
    })
    if(Object.values(address).some(Boolean))card.addresses.push(address)
    if(!card.fullName)card.fullName=[card.firstName,card.lastName].filter(Boolean).join(' ')
    card.needsReview=!labelOf(card)||!card.emailAddresses.length&&!card.phoneNumbers.length
    if(!labelOf(card)&&!card.emailAddresses.length&&!card.phoneNumbers.length){invalid++;continue}
    const parsed=cardSchema.safeParse(card)
    if(!parsed.success){invalid++;continue}
    contacts.push({card:parsed.data,source,warnings})
  }
  return {contacts,invalid,total:data.length}
}
const phoneKey=(value:string)=>{const s=value.trim().replace(/^00/,'+');if(!s.startsWith('+'))return s.replace(/[^0-9]/g,'');return parsePhoneNumberFromString(s)?.number??s.replace(/[^0-9+]/g,'')}
function keys(contact:Contact){
  const c=contact.card;return [...new Set([...(contact.uid?['uid:'+contact.uid]:[]),...c.phoneNumbers.map(p=>phoneKey(p.number)).filter(p=>p.length>=7).map(p=>'p:'+p),...c.emailAddresses.map(e=>e.trim().toLowerCase()).filter(Boolean).map(e=>'e:'+e),...(normalizedCardName(c)?['n:'+normalizedCardName(c)]:[])])]
}
export function candidateIndex(existing:Contact[]){
  const index=new Map<string,Contact[]>()
  for(const contact of existing)for(const key of keys(contact)){const group=index.get(key)??[];if(group.length<20)group.push(contact);index.set(key,group)}
  return (contact:Contact)=>[...new Map(keys(contact).flatMap(key=>index.get(key)??[]).filter(c=>c.card.id!==contact.card.id).map(c=>[c.card.id,c])).values()].slice(0,20)
}
export function mergeContact(old:Contact,next:Contact):Contact{
  const card=cardSchema.parse(combine(old.card,next.card,true))
  return {card,source:old.source,warnings:[...new Set([...old.warnings,...next.warnings,'merged-conversion'])]}
}
export async function bridgeFile(contacts:Contact[],format:Format){
  const name='claudevizit-rehber-'+new Date().toISOString().slice(0,10)+'.'+format
  if(format==='vcf')return new File([contacts.map(c=>c.raw??vcard([c.card])).join('')],name,{type:'text/vcard'})
  const {makeFile}=await import('./export')
  const file=await makeFile(contacts.map(c=>c.card),format)
  return new File([file],name,{type:file.type})
}

export function matchReason(a:Contact,b:Contact):'same-fields'|'uid'|'email'|'shared-phone'|'phone'|'name'{
  const left=a.card,right=b.card
  const name=normalizedCardName(left),otherName=normalizedCardName(right)
  const email=left.emailAddresses.some(e=>right.emailAddresses.some(v=>v.trim().toLowerCase()===e.trim().toLowerCase()))
  const phone=left.phoneNumbers.some(p=>phoneKey(p.number).length>=7&&right.phoneNumbers.some(v=>phoneKey(v.number)===phoneKey(p.number)))
  if(name&&name===otherName&&email&&phone)return 'same-fields'
  if(a.uid&&a.uid===b.uid)return 'uid'
  if(email)return 'email'
  if(phone)return name&&otherName&&name!==otherName?'shared-phone':'phone'
  return 'name'
}

// Only normalize unencoded TEL/EMAIL values in original vCards. Preserve property
// names, parameters, groups, unknown properties, and all unrelated physical lines.
// Do not remove entries with distinct metadata, even if their values coincide.
export function normalizeOriginalVcf(contact:Contact,normalize:(card:Card)=>Card):Contact{
  if(!contact.raw)return {...contact,card:normalize(contact.card)}
  const next=normalize(contact.card)
  const lines=contact.raw.split(/\r\n|\n|\r/)
  const rewritten=lines.map((line,i)=>{
    if(/^[ \t]/.test(lines[i+1]??'')||/ENCODING=|CHARSET=/i.test(line))return line
    const m=line.match(/^((?:[^:"]|"[^"]*")*):([^\r\n]*)$/)
    if(!m)return line
    const [,head,value]=m
    const name=head.split(';')[0].split('.').at(-1)?.toUpperCase()
    if(name==='TEL'){
      const prefix=/^tel:/i.test(value)?value.slice(0,4):''
      const number=value.slice(prefix.length)
      const source=contact.card.phoneNumbers.find(p=>p.number===number)
      if(!source)return line
      const normalized=normalize({...contact.card,phoneNumbers:[source]}).phoneNumbers[0]?.number
      return normalized?head+':'+prefix+normalized:line
    }
    if(name==='EMAIL'&&contact.card.emailAddresses.includes(value))return head+':'+value.trim()
    return line
  }).join('\r\n')
  if(rewritten===contact.raw)return contact
  const parsed=parseVcf(rewritten).contacts[0]
  if(!parsed)return contact
  return {...contact,raw:rewritten,card:{...contact.card,phoneNumbers:parsed.card.phoneNumbers,emailAddresses:parsed.card.emailAddresses,updatedAt:next.updatedAt}}
}
