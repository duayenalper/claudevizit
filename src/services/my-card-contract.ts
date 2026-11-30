import {z} from 'zod'
import {newCard,safeUrl,type Card} from './card-contract'
import {vcard,addressText} from './file-contract'
export const templates=['minimal','corporate','dark','modern'] as const
export const accents=['#17684e','#2459a6','#7c3aed','#a83c55','#a65b10','#147d83','#344054','#111827'] as const
export const personalFields=['firstName','lastName','fullName','company','jobTitle','department','phoneNumbers','emailAddresses','websites','addresses','socialLinks','notes'] as const
const short=z.string().max(300)
const image=z.string().max(600_000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
const contactSchema=z.object({firstName:short,lastName:short,fullName:short,company:short,jobTitle:short,department:short,phoneNumbers:z.array(z.object({number:short,kind:z.enum(['mobile','work','fax','other'])})).max(8),emailAddresses:z.array(short).max(8),websites:z.array(short).max(8),addresses:z.array(z.object({street:short,city:short,country:short,postalCode:short})).max(2),socialLinks:z.array(short).max(8),notes:z.string().max(600)})
export const personalSchema=z.object({id:z.uuid(),label:z.string().min(1).max(100),contact:contactSchema,template:z.enum(templates),accent:z.string().regex(/^#[0-9a-fA-F]{6}$/),profileImage:image.optional(),companyLogo:image.optional(),showPhoto:z.boolean(),showLogo:z.boolean(),showQr:z.boolean(),visible:z.array(z.enum(personalFields)).max(personalFields.length),phones:z.array(z.boolean()).max(8),emails:z.array(z.boolean()).max(8),isDefault:z.boolean(),createdAt:z.iso.datetime(),updatedAt:z.iso.datetime()}).refine(p=>p.phones.length===p.contact.phoneNumbers.length&&p.emails.length===p.contact.emailAddresses.length&&[...p.contact.websites,...p.contact.socialLinks].every(v=>!v.trim()||!!safeUrl(v)),{message:'Invalid sharing selection or URL'})
export type PersonalCard=z.infer<typeof personalSchema>
export type PersonalField=typeof personalFields[number]
export const personalLimit=30
export function newPersonal(source?:Card):PersonalCard{
  const c=source??newCard()
  const contact=contactSchema.parse(Object.fromEntries(personalFields.map(k=>[k,k==='notes'?'':c[k]])))
  return {id:crypto.randomUUID(),label:'',contact,template:'minimal',accent:accents[0],showPhoto:true,showLogo:true,showQr:true,visible:[...personalFields],phones:contact.phoneNumbers.map(()=>true),emails:contact.emailAddresses.map(()=>true),isDefault:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}
}
export function publicContact(p:PersonalCard):Card{
  const c=newCard()
  for(const key of personalFields){
    if(!p.visible.includes(key))continue
    Object.assign(c,{[key]:p.contact[key]})
  }
  c.phoneNumbers=c.phoneNumbers.filter((v,i)=>p.phones[i]===true&&v.number.trim())
  c.emailAddresses=c.emailAddresses.filter((v,i)=>p.emails[i]===true&&v.trim())
  c.websites=c.websites.filter(v=>v.trim())
  c.socialLinks=c.socialLinks.filter(v=>v.trim())
  c.addresses=c.addresses.filter(a=>Object.values(a).some(v=>v.trim()))
  // Display name may contain first and last name, so hide it when either is hidden.
  if(!p.visible.includes('firstName')||!p.visible.includes('lastName'))c.fullName=''
  return c
}
export function publicName(c:Card){return c.fullName||[c.firstName,c.lastName].filter(Boolean).join(' ')}
export function publicVcf(p:PersonalCard){return vcard([publicContact(p)])}
export function publicLines(p:PersonalCard){
  const c=publicContact(p)
  return [publicName(c),c.jobTitle,c.company,c.department,...c.phoneNumbers.map(v=>v.number),...c.emailAddresses,...c.websites,...c.addresses.map(addressText),...c.socialLinks,c.notes].filter(Boolean)
}
export function publicText(p:PersonalCard){return publicLines(p).join('\n')}
export function personalFilename(p:PersonalCard,suffix:string){const name=publicName(publicContact(p)).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70);return 'claudevizit-'+(name||'card')+suffix}
