import {z} from 'zod'
import {normalizePhone,labelOf,type Card} from './card-contract'
import {publicContact,publicName,type PersonalCard} from './my-card-contract'
import {parsePhoneNumberFromString} from 'libphonenumber-js'
export const channels=['phone','whatsapp','email','meeting','online','event','other'] as const
export const followKinds=['phone','whatsapp','email','meeting','offer','document','other'] as const
export const eventKinds=['fair','conference','networking','meeting','industry','visit','other'] as const
const base={id:z.string().min(1).max(100),createdAt:z.iso.datetime(),updatedAt:z.iso.datetime()}
const note=z.string().max(3000)
const template=z.object({...base,kind:z.literal('template'),name:z.string().trim().min(1).max(100),category:z.string().max(100),channel:z.enum(['whatsapp','email']),language:z.enum(['tr','en']),subject:z.string().max(300),body:z.string().max(6000),favorite:z.boolean()})
const interaction=z.object({...base,kind:z.literal('interaction'),cardId:z.uuid(),channel:z.enum(channels),at:z.iso.datetime(),note,nextDate:z.iso.date().optional()})
const follow=z.object({...base,kind:z.literal('follow'),cardId:z.uuid(),title:z.string().trim().min(1).max(150),type:z.enum(followKinds),date:z.iso.date(),time:z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),note,status:z.enum(['pending','done','cancelled']),eventId:z.string().optional()})
const event=z.object({...base,kind:z.literal('event'),name:z.string().trim().min(1).max(150),type:z.enum(eventKinds),start:z.iso.date(),end:z.iso.date().optional(),location:z.string().max(200),note,status:z.enum(['active','completed']),collecting:z.boolean()})
const link=z.object({...base,kind:z.literal('link'),cardId:z.uuid(),eventId:z.string().min(1).max(100)})
export const networkSchema=z.discriminatedUnion('kind',[template,interaction,follow,event,link])
export type NetworkRecord=z.infer<typeof networkSchema>
export type Template=z.infer<typeof template>
export type Interaction=z.infer<typeof interaction>
export type Follow=z.infer<typeof follow>
export type EventRecord=z.infer<typeof event>
export type EventLink=z.infer<typeof link>
export const networkLimit=25000
export function newMeta(){const now=new Date().toISOString();return {id:crypto.randomUUID(),createdAt:now,updatedAt:now}}
export function localDate(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
export function localDateTime(date=new Date()){return localDate(date)+'T'+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')}
export function dateOffset(days:number,date=new Date()){const copy=new Date(date);copy.setDate(copy.getDate()+days);return localDate(copy)}
export function monthOffset(date=new Date()){const d=new Date(date),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+1);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return localDate(d)}
export function followGroup(f:Follow,now=new Date()){
  if(f.status!=='pending')return f.status
  const today=localDate(now)
  if(f.date<today || f.date===today&&f.time&&f.time<localDateTime(now).slice(11))return 'late'
  return f.date===today?'today':'upcoming'
}
export function localInstant(date:string,time:string){
  const parsed=new Date(date+'T'+time+':00')
  if(!Number.isFinite(parsed.getTime())||localDateTime(parsed)!==date+'T'+time)throw new Error('invalid-local-time')
  return parsed
}
export const variableNames=['ad','soyad','tam_ad','sirket','unvan','departman','telefon','eposta','etkinlik','tanisma_tarihi','bugunun_tarihi','benim_adim','benim_sirketim','benim_unvanim','benim_telefonum','benim_epostam','benim_web_sitem'] as const
export function valuesFor(c:Card,p?:PersonalCard,eventName='',metDate='',now=new Date()){
  const self=p?publicContact(p):undefined
  return {ad:c.firstName,soyad:c.lastName,tam_ad:labelOf(c),sirket:c.company,unvan:c.jobTitle,departman:c.department,telefon:c.phoneNumbers[0]?.number??'',eposta:c.emailAddresses[0]??'',etkinlik:eventName,tanisma_tarihi:metDate,bugunun_tarihi:localDate(now),benim_adim:self?publicName(self):'',benim_sirketim:self?.company??'',benim_unvanim:self?.jobTitle??'',benim_telefonum:self?.phoneNumbers[0]?.number??'',benim_epostam:self?.emailAddresses[0]??'',benim_web_sitem:self?.websites[0]??''}
}
export function renderTemplate(source:string,values:Record<string,string>){
  const missing=new Set<string>()
  const text=source.replace(/\{\{([^{}]*)\}\}/g,(_,raw:string)=>{const key=raw.trim();const value=Object.hasOwn(values,key)?values[key]:'';if(!value?.trim()){missing.add(key||'?');return ''}return value})
  return {text,missing:[...missing]}
}
export function whatsappLink(c:Card,phone:string,body:string){
  const raw=phone.trim().replace(/^00/,'+')
  if(!/^[+0-9 ()-]+$/.test(raw))return undefined
  const number=c.importSource?raw.replace(/[^0-9+]/g,''):normalizePhone(raw)
  if(!/^\+[1-9]\d{6,14}$/.test(number)||!parsePhoneNumberFromString(number)?.isValid())return undefined
  return 'https://wa.me/'+number.slice(1)+'?text='+encodeURIComponent(body)
}
export function emailLink(email:string,subject:string,body:string){
  if(!/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email)||/[\r\n]/.test(subject))return undefined
  return 'mailto:'+encodeURIComponent(email)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
}
const entries=[
  ['Tanışma sonrası teşekkür','Thank you after meeting','Tanıştığımıza memnun oldum. İletişimde kalmak isterim.','It was a pleasure meeting you. I would like to stay in touch.'],
  ['Fuar sonrası iletişim','After an event','{{etkinlik}} kapsamında tanıştığımıza memnun oldum. İş birliği fırsatlarını konuşabiliriz.','It was a pleasure meeting at {{etkinlik}}. I would like to discuss possible collaboration.'],
  ['Toplantı sonrası teşekkür','Thank you after a meeting','Toplantı için teşekkür ederim. Görüştüğümüz konulara ilişkin iletişimde kalalım.','Thank you for the meeting. Let us stay in touch about our discussion.'],
  ['Yeni toplantı talebi','Meeting request','Uygun olduğunuz bir zamanda kısa bir toplantı yapabilir miyiz?','Could we arrange a short meeting at a convenient time?'],
  ['Ürün veya hizmet tanıtımı','Product or service introduction','Sunduğumuz hizmetler hakkında kısa bilgi vermek isterim. Uygun olursanız konuşabiliriz.','I would like to introduce our services. Let me know if you are available to discuss.'],
  ['Teklif gönderme','Send proposal','Görüşmemiz doğrultusunda teklifimizi paylaşmak isterim.','I would like to share our proposal following our discussion.'],
  ['Teklif sonrası takip','Proposal follow-up','Paylaştığımız teklif hakkında değerlendirmenizi öğrenmek isterim.','I would appreciate your feedback on the proposal we shared.'],
  ['İş birliği talebi','Collaboration request','Olası iş birliği fırsatlarını birlikte değerlendirmek isterim.','I would like to explore potential collaboration opportunities.'],
  ['Yeniden iletişim','Reconnect','Uzun zaman oldu. Yeniden iletişim kurmak ve gelişmelerinizi duymak isterim.','It has been a while. I would love to reconnect and hear your updates.'],
  ['İletişim bilgilerimi paylaş','Share contact details','İletişim bilgilerim: {{benim_adim}} · {{benim_telefonum}} · {{benim_epostam}}','My contact details: {{benim_adim}} · {{benim_telefonum}} · {{benim_epostam}}'],
  ['Toplantı hatırlatma','Meeting reminder','Planladığımız toplantıyı hatırlatmak isterim. Uygunluğunuzu doğrulayabilir misiniz?','A reminder about our planned meeting. Could you confirm your availability?'],
  ['Profesyonel selamlama','Professional greeting','Umarım iyisinizdir. İletişimde kalmak isterim.','I hope you are well. I would like to stay in touch.']
]
export function builtins(language:'tr'|'en',channel:'whatsapp'|'email'):Template[]{
  const tr=language==='tr'
  return entries.map(([title,en,body,english],i)=>({id:'system:'+language+':'+channel+':'+i,kind:'template',name:tr?title:en,category:tr?'Profesyonel':'Professional',channel,language,subject:tr?title:en,body:(tr?'Merhaba {{tam_ad}},\n\n':'Hello {{tam_ad}},\n\n')+(tr?body:english)+(tr?'\n\nİyi çalışmalar,\n{{benim_adim}}':'\n\nBest regards,\n{{benim_adim}}'),favorite:false,createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z'}))
}
