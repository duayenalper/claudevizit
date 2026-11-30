import {fold,labelOf,type Card} from './card-contract'
import {followGroup,localDate,type NetworkRecord} from './networking-contract'
import {usable} from './contact-health'
export type Filters=Record<string,string>
export function filterArchive(data:Card[],filters:Filters,network:NetworkRecord[],now=new Date()){
  const byCard=new Map<string,NetworkRecord[]>()
  for(const r of network)if('cardId' in r){const rows=byCard.get(r.cardId)??[];rows.push(r);byCard.set(r.cardId,rows)}
  const same=(a:string,b:string)=>fold(a.trim().replace(/\s+/g,' '))===fold(b.trim().replace(/\s+/g,' '))
  return data.filter(c=>{
    const rows=byCard.get(c.id)??[]
    const f=filters
    return (!f.company||same(c.company,f.company))&&(!f.city||c.addresses.some(a=>same(a.city,f.city)))&&(!f.country||c.addresses.some(a=>same(a.country,f.country)))&&(!f.tag||c.tags.includes(f.tag))&&(!f.event||rows.some(r=>r.kind==='link'&&r.eventId===f.event))&&(!f.favorite||c.isFavorite===(f.favorite==='yes'))&&(!f.source||(c.importSource??c.sourceType)===f.source)&&(!f.created||c.createdAt.slice(0,10)>=f.created)&&(!f.updated||c.updatedAt.slice(0,10)>=f.updated)&&(!f.phone||!!c.phoneNumbers.length===(f.phone==='yes'))&&(!f.email||!!c.emailAddresses.length===(f.email==='yes'))&&(!f.review||c.needsReview===(f.review==='yes'))&&(!f.channel||usable(c)===(f.channel==='yes'))&&(!f.follow||rows.some(r=>r.kind==='follow'&&r.status==='pending'&&(f.follow==='pending'||followGroup(r,now)===f.follow)))&&(!f.interaction||!rows.some(r=>r.kind==='interaction'))&&(!f.lastInteraction||rows.some(r=>r.kind==='interaction'&&r.at.slice(0,10)>=f.lastInteraction))&&(!f.month||c.createdAt.slice(0,7)===localDate(now).slice(0,7))
  })
}
export function groupsOf(data:Card[],key:string,network:NetworkRecord[]){
  const events=new Map(network.filter(r=>r.kind==='event').map(r=>[r.id,r.name]))
  const links=new Map<string,string[]>()
  for(const r of network)if(r.kind==='link'){const list=links.get(r.cardId)??[];list.push(r.eventId);links.set(r.cardId,list)}
  const result=new Map<string,{key:string;name:string;cards:Card[]}>()
  for(const c of data){
    const names=key==='company'?[c.company]:key==='city'||key==='country'?c.addresses.map(a=>a[key]):key==='tag'?c.tags:key==='event'?links.get(c.id)??[]:['']
    const distinct=new Map(names.filter(Boolean).map(n=>[key==='event'?n:fold(n.trim().replace(/\s+/g,' ')),key==='event'?events.get(n)??n:n]))
    if(!distinct.size)distinct.set('','')
    for(const [k,name] of distinct){const row=result.get(k)??{key:k,name,cards:[]};row.cards.push(c);result.set(k,row)}
  }return [...result.values()].sort((a,b)=>a.name.localeCompare(b.name,'tr'))
}
export function sortArchive(data:Card[],sort:string,network:NetworkRecord[]){
  const last=new Map<string,string>(),next=new Map<string,string>()
  for(const r of network){if(r.kind==='interaction'&&(r.at> (last.get(r.cardId)??'')))last.set(r.cardId,r.at);if(r.kind==='follow'&&r.status==='pending'&&r.date<(next.get(r.cardId)??'9999'))next.set(r.cardId,r.date)}
  return [...data].sort((a,b)=>sort==='az'?labelOf(a).localeCompare(labelOf(b),'tr'):sort==='za'?labelOf(b).localeCompare(labelOf(a),'tr'):sort==='old'?a.createdAt.localeCompare(b.createdAt):sort==='updated'?b.updatedAt.localeCompare(a.updatedAt):sort==='company'?a.company.localeCompare(b.company,'tr'):sort==='interaction'?(last.get(b.id)??'').localeCompare(last.get(a.id)??''):sort==='follow'?(next.get(a.id)??'9999').localeCompare(next.get(b.id)??'9999'):b.createdAt.localeCompare(a.createdAt))
}
