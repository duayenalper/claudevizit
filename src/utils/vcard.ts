import {publicContact,publicName,publicVcf,personalFilename,type PersonalCard} from '../services/my-card-contract'
import {vcard,parseBackup} from '../services/file-contract'
import type {Card} from '../services/card-contract'
import {newCard} from '../services/card-contract'

export {publicVcf,personalFilename,publicName,publicContact}

export function vcardFile(profile:PersonalCard){
  return new File([publicVcf(profile)],personalFilename(profile,'.vcf'),{type:'text/vcard'})
}

export function cardsToVcf(cards:Card[]){
  return new File([vcard(cards)],'claudevizit-contacts.vcf',{type:'text/vcard'})
}

/** Best-effort read of a single vCard / photo-free JSON contact for the identity tools. */
export async function readContactFile(file:File):Promise<Card[]>{
  const text=await file.text()
  if(/\bBEGIN:VCARD\b/i.test(text)){
    const blocks=text.split(/END:VCARD/i).map(b=>b.trim()).filter(Boolean)
    return blocks.map((block)=>{
      const body=block.includes('BEGIN:VCARD')?block+'\nEND:VCARD':'BEGIN:VCARD\n'+block+'\nEND:VCARD'
      const fn=/^FN[;:][^\n]*/im.exec(body)?.[0]?.replace(/^FN[;:]/i,'').trim()??''
      const org=/^ORG[;:][^\n]*/im.exec(body)?.[0]?.replace(/^ORG[;:]/i,'').split(';')[0]?.trim()??''
      const title=/^TITLE[;:][^\n]*/im.exec(body)?.[0]?.replace(/^TITLE[;:]/i,'').trim()??''
      const emails=[...body.matchAll(/^EMAIL[^:]*:([^\r\n]+)/gim)].map(m=>m[1].trim()).filter(Boolean)
      const phones=[...body.matchAll(/^TEL[^:]*:([^\r\n]+)/gim)].map(m=>({number:m[1].trim(),kind:'mobile' as const})).filter(p=>p.number)
      const urls=[...body.matchAll(/^URL[^:]*:([^\r\n]+)/gim)].map(m=>m[1].trim()).filter(Boolean)
      const c=newCard()
      c.id=crypto.randomUUID()
      c.fullName=fn
      c.company=org
      c.jobTitle=title
      c.emailAddresses=emails.slice(0,8)
      c.phoneNumbers=phones.slice(0,8)
      c.websites=urls.slice(0,8)
      c.importSource='vcf'
      return c
    }).filter(c=>c.fullName||c.emailAddresses.length||c.phoneNumbers.length)
  }
  try{
    return parseBackup(JSON.parse(text))
  }catch{
    throw new Error('unsupported')
  }
}
