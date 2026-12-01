import type {Card} from './card-contract'
import {groupsOf} from './archive-filters'
import {followGroup,localDate,dateOffset,type NetworkRecord} from './networking-contract'
export type Period='30'|'90'|'12m'|'all'
const validDate=(s:string)=>{const d=new Date(s);return Number.isFinite(d.getTime())?d:undefined}
export function insights(data:Card[],network:NetworkRecord[],now=new Date()){
 const cards=[...new Map(data.map(c=>[c.id,c])).values()],ids=new Set(cards.map(c=>c.id))
 const rows=network.filter(r=>!('cardId' in r)||ids.has(r.cardId))
 const today=localDate(now),month=today.slice(0,7),previous=localDate(new Date(now.getFullYear(),now.getMonth()-1,1)).slice(0,7)
 const dates=cards.flatMap(c=>{const d=validDate(c.createdAt);return d&&d<=now?[localDate(d)]:[]})
 const since=(n:number)=>dates.filter(d=>d>=dateOffset(1-n,now)&&d<=today).length
 const distribution=(key:string)=>groupsOf(cards,key,[]).filter(g=>g.key).map(g=>({name:g.name,count:g.cards.length})).sort((a,b)=>b.count-a.count)
 const sources:Record<string,number>={scan:0,claude:0,manual:0,vcf:0,csv:0,xlsx:0,qr:0,text:0,picker:0,unknown:0}
 for(const c of cards){const key=c.importSource??(c.scanEngine==='claude'?'claude':c.sourceType);sources[typeof key==='string'&&Object.hasOwn(sources,key)?key:'unknown']++}
 const interactions=rows.filter(r=>r.kind==='interaction'),follows=rows.filter(r=>r.kind==='follow'),events=rows.filter(r=>r.kind==='event'),links=rows.filter(r=>r.kind==='link')
 const channels:Record<string,number>={};for(const r of interactions)channels[r.channel]=(channels[r.channel]??0)+1
 const counts={pending:0,late:0,today:0,done:0,cancelled:0};for(const f of follows){counts[f.status]++;if(f.status==='pending'){const g=followGroup(f,now);if(g==='late'||g==='today')counts[g]++}}
 const byId=new Map(cards.map(c=>[c.id,c])),linked=new Set<string>(),eventPeople=new Map<string,Set<string>>(),eventFollows=new Map<string,typeof follows>()
 const eventIds=new Set(events.map(e=>e.id))
 for(const l of links)if(eventIds.has(l.eventId)){linked.add(l.cardId);const set=eventPeople.get(l.eventId)??new Set();set.add(l.cardId);eventPeople.set(l.eventId,set)}
 for(const f of follows)if(f.eventId){const list=eventFollows.get(f.eventId)??[];list.push(f);eventFollows.set(f.eventId,list)}
 const eventStats=events.map(e=>{const people=[...(eventPeople.get(e.id)??[])].flatMap(id=>byId.get(id)??[]),fs=eventFollows.get(e.id)??[];return {id:e.id,name:e.name,date:e.start,people:people.length,companies:groupsOf(people,'company',[]).filter(g=>g.key).length,follows:fs.length,done:fs.filter(f=>f.status==='done').length,pending:fs.filter(f=>f.status==='pending').length}})
 const interactionDates=interactions.flatMap(r=>{const d=validDate(r.at);return d&&d<=now?[localDate(d)]:[]})
 const companies=distribution('company'),cities=distribution('city'),countries=distribution('country'),tags=distribution('tag')
 return {total:cards.length,favorites:cards.filter(c=>c.isFavorite).length,companies,cities,countries,tags,sources,dates,month:dates.filter(d=>d.startsWith(month)).length,previous:dates.filter(d=>d.startsWith(previous)).length,days7:since(7),days30:since(30),days90:since(90),interactions:interactions.length,interactionMonth:interactionDates.filter(d=>d.startsWith(month)).length,interaction30:interactionDates.filter(d=>d>=dateOffset(-29,now)).length,channels,counts,completion:counts.pending+counts.done?Math.round(100*counts.done/(counts.pending+counts.done)):null,events:eventStats,activeEvents:events.filter(e=>e.status==='active').length,completedEvents:events.filter(e=>e.status==='completed').length,linked:linked.size,noInteraction:cards.length-new Set(interactions.map(r=>r.cardId)).size}
}
export function timeline(dates:string[],period:Period,now=new Date()){
 const start=period==='30'?dateOffset(-29,now):period==='90'?dateOffset(-89,now):period==='12m'?localDate(new Date(now.getFullYear(),now.getMonth()-11,1)):undefined
 const bins=new Map<string,number>(),today=localDate(now)
 const key=(d:string)=>period==='30'?d:d.slice(0,7)
 if(start){const d=new Date(start+'T12:00:00');while(localDate(d)<=today){bins.set(key(localDate(d)),0);d.setDate(d.getDate()+1)}}
 for(const d of dates)if(d<=today&&(!start||d>=start)){const k=key(d);bins.set(k,(bins.get(k)??0)+1)}
 return [...bins].sort(([a],[b])=>a.localeCompare(b)).map(([name,count])=>({name,count}))
}
export function summary(s:ReturnType<typeof insights>,score:number|null,period:Period,now=new Date()){
 return {activeContacts:s.total,newContacts:timeline(s.dates,period,now).reduce((n,b)=>n+b.count,0),period,companies:s.companies.length,events:s.events.length,completedFollowups:s.counts.done,healthScore:score}
}
