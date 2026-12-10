import { fold, newCard, normalizePhone, type Card } from './card-contract'
import {parsePhoneNumberFromString} from 'libphonenumber-js'
export interface OcrLine { text:string; confidence:number; height?:number; box?:{x0:number;y0:number;x1:number;y1:number} }
export interface OcrResult { text:string; confidence:number; lines:OcrLine[] }
const title = /\b(genel mudur|yonetim kurulu baskani|satis muduru|bilgisayar muhendisi|mimar|avukat|doktor|kurucu|yonetici|mudur|muhendis|ceo|cto|cfo|founder|manager|director|engineer|architect|designer|tasarimci(?:si)?|attorney|president|head of|coordinator|specialist|uzman|koordinator)\b/
const organization = /\b(ltd|llc|inc|corp|gmbh|sirketi|holding|group|studio|teknoloji|technology|teknolojileri|ajans|agency|a\s?\.\s?s)\b/
const address = /\b(adres|address|mah(?:alle)?|sok(?:ak)?|cad(?:de)?|street|avenue|boulevard|postal|zip)\b/
const website = /(?:https?:\/\/|www\.)[^\s,;<>]+|\b(?:[a-z\d-]+\.)+(?:com(?:\.tr)?|org(?:\.tr)?|net|io|co(?:\.uk)?|tr|dev|biz|info)(?:\/[^\s,;<>]*)?/gi
const email = /[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi
const validEmail=(value:string)=>/^[a-z\d_%+-]+(?:\.[a-z\d_%+-]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z]{2,}$/i.test(value)
// Only repair whitespace around @ in clearly labelled OCR text; never substitute characters.
function emailLine(text:string){
  const labelled=/^(?:e[ -]?mail|e[ -]?posta|mail|e)\s*:/i.test(text)
  const repaired=labelled?text.replace(/([a-z\d_%+.-])\s+@\s*([a-z\d])/gi,'$1@$2').replace(/([a-z\d_%+.-])@\s+([a-z\d])/gi,'$1@$2'):text
  return {text:repaired,changed:repaired!==text}
}
const phone = /(?:\+|00)?\d[\d ().-]{6,}\d(?:\s*(?:ext\.?|dahili|x)\s*\d{1,8})?/gi
export class BusinessCardParser {
  parse(result:OcrResult):Card {
    const card = newCard('scan')
    card.rawOcrText=result.text.slice(0,30000)
    card.ocrConfidence=result.confidence
    const candidates:OcrLine[]=[]
    const set = <K extends keyof Card>(key:K,value:Card[K],line:OcrLine,limit=100) => {
      card[key]=value
      card.fieldConfidence[key]=Math.min(card.fieldConfidence[key]??100,line.confidence,limit)
    }
    const lines=result.lines.length ? result.lines : result.text.split('\n').map(text=>({text,confidence:result.confidence}))
    for (const source of lines) {
      const line={...source,text:source.text.trim().slice(0,1500)}
      if (!line.text) continue
      const text=line.text
      const normalized=fold(text)
      const candidate=emailLine(text)
      const emails=(candidate.text.match(email)??[]).filter(validEmail)
      const withoutEmails=candidate.text.replace(email,'')
      const urls=withoutEmails.match(website)??[]
      if (emails.length) set('emailAddresses',[...new Set([...card.emailAddresses,...emails])],line,candidate.changed?65:100)
      for (const match of urls) {
        const url=match.replace(/[.)]+$/,'')
        const key=/(linkedin\.com|instagram\.com|facebook\.com|x\.com|twitter\.com)/i.test(url)?'socialLinks':'websites'
        set(key,[...new Set([...card[key],url])],line)
      }
      const contactText=withoutEmails.replace(website,'')
      const labelled=text.match(/^([^:]{1,25}):\s*(.+)$/)
      if(labelled){const key=fold(labelled[1]),value=labelled[2].trim();if(/^(ad soyad|full name|name)$/.test(key)){set('fullName',value,line,79);continue}if(/^(company|sirket|firma|organization)$/.test(key)){set('company',value,line,89);continue}if(/^(title|job title|unvan)$/.test(key)){set('jobTitle',value,line,89);continue}}
      if (address.test(normalized) || /^(?:sehir|city|country|ulke|postcode|posta kodu)\s*:/.test(normalized)) {
        const current=card.addresses[0]??{street:'',city:'',country:'',postalCode:''}
        const value=text.replace(/^[^:]+:\s*/,'')
        if (/^(sehir|city)\s*:/.test(normalized)) current.city=value
        else if (/^(ulke|country)\s*:/.test(normalized)) current.country=value
        else if (/^(postal|zip|postcode|posta kodu)/.test(normalized)) current.postalCode=value
        else {
          current.street=[current.street,value].filter(Boolean).join(', ')
          current.postalCode ||= value.match(/\b\d{5}\b/)?.[0]??''
        }
        set('addresses',[current],line,79)
        continue
      }
      const phones=[...contactText.matchAll(phone)].map(m=>{
        const previous=contactText.slice(0,m.index).split(/\s{2,}|[|;]/).at(-1)??''
        const hint=fold(previous).replace(/[\d().+ -]+/g,' ')
        const kind=/\b(faks|fax|f)\b/.test(hint)?'fax':/\b(gsm|cep|mobile|mobil|m)\b/.test(hint)?'mobile':/\b(tel|office|telefon|work|t|p)\b/.test(hint)?'work':'other'
        const raw=m[0].replace(/\s+dahili\s+/i,' ext ')
        const parsed=parsePhoneNumberFromString(raw.replace(/^00/,'+'),'TR')
        // Unlabelled impossible digit sequences (e.g. reference IDs) are not contact numbers.
        if(!parsed?.isPossible()&&kind==='other')return undefined
        return {number:parsed?.isPossible()?normalizePhone(raw):raw.trim(),kind,uncertain:!parsed?.isPossible()} as Card['phoneNumbers'][number]&{uncertain:boolean}
      }).filter((p):p is Card['phoneNumbers'][number]&{uncertain:boolean}=>!!p).filter(p=>p.number.split(' ext ')[0].replace(/\D/g,'').length>=7 && p.number.split(' ext ')[0].replace(/\D/g,'').length<=15)
      if (phones.length) {
        set('phoneNumbers',[...new Map([...card.phoneNumbers,...phones.map(({number,kind})=>({number,kind}))].map(p=>[p.number,p])).values()],line,phones.some(p=>p.uncertain)?65:100)
      } else if(emails.length||urls.length) {continue
      } else if (/^(departman|department|birim)\s*:/.test(normalized)) {
        set('department',text.split(':').slice(1).join(':').trim(),line)
      } else if (/^(notlar?|notes?)\s*:/.test(normalized)) {
        set('notes',text.split(':').slice(1).join(':').trim(),line)
      } else if (!card.jobTitle && title.test(normalized)) {
        set('jobTitle',text,line,89)
      } else if (!card.company && organization.test(normalized)) {
        set('company',text,line,79)
      } else if (/^\p{L}+(?:[ '\u2019-]\p{L}+){1,3}$/u.test(text)) {
        candidates.push(line)
      }
    }
    const name=candidates.reduce<OcrLine|undefined>((best,line)=>!best||(line.height??0)>(best.height??0)*1.2 ? line:best,undefined)
    if (name && !card.fullName) {
      const parts=name.text.split(/\s+/)
      set('fullName',name.text,name,76)
      set('lastName',parts.pop()??'',name,72)
      set('firstName',parts.join(' '),name,72)
    }
    card.needsReview=result.confidence<85 || Object.values(card.fieldConfidence).some(value=>value<80) || !name
    return card
  }
}
