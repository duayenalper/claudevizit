import {newCard,cardSchema,normalizePhone} from './card-contract'
import {bridgeLimits,type ParsedContacts} from './contact-bridge'
import type {PhoneContact} from './platform-capabilities'
export function pickedContacts(rows:PhoneContact[]):ParsedContacts{
 if(rows.length>bridgeLimits.records)throw new Error('limit')
 const contacts:ParsedContacts['contacts']=[];let invalid=0,bytes=0
 const clip=(v:unknown)=>typeof v==='string'?v.trim().slice(0,1500):''
 const values=(v:unknown)=>Array.isArray(v)?[...new Set(v.slice(0,100).map(clip).filter(Boolean))]:[]
 for(const r of rows){const card={...newCard(),importSource:'picker' as const,needsReview:true}
  card.fullName=values(r.name).join(' / ').slice(0,1500)
  card.phoneNumbers=values(r.tel).map(number=>({number:normalizePhone(number)||number,kind:'other'}))
  card.emailAddresses=values(r.email)
  card.addresses=(Array.isArray(r.address)?r.address.slice(0,100):[]).map(a=>({street:values(a.addressLine).join(', ').slice(0,1500),city:clip(a.city),country:clip(a.country),postalCode:clip(a.postalCode)})).filter(a=>Object.values(a).some(Boolean))
  if(!card.fullName&&!card.phoneNumbers.length&&!card.emailAddresses.length&&!card.addresses.length){invalid++;continue}
  const parsed=cardSchema.parse(card);bytes+=new Blob([JSON.stringify(parsed)]).size;if(bytes>bridgeLimits.bytes)throw new Error('limit')
  contacts.push({card:parsed,source:'picker',warnings:['picker-limited-fields']})
 }
 return {contacts,total:rows.length,invalid}
}
