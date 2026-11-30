import {z} from 'zod'
import {cards,db,cardSchema,type Card} from './cards'
import {networking,moveContactLinks} from './networking-store'
import {networkSchema,networkLimit,type NetworkRecord} from './networking-contract'
export const retentionDays=30
const base=z.object({id:z.string().max(120000)})
export const toolSchema=z.discriminatedUnion('kind',[
  base.extend({kind:z.literal('trash'),card:cardSchema,relations:z.array(networkSchema).max(25000),deletedAt:z.iso.datetime()}),
  base.extend({kind:z.literal('ignore'),key:z.string().max(2000000)}),
  base.extend({kind:z.literal('list'),name:z.string().max(200),filters:z.record(z.string(),z.string().max(1500)),favorite:z.boolean()})
])
export type ToolRecord=z.infer<typeof toolSchema>
export type Trash=Extract<ToolRecord,{kind:'trash'}>
export const archiveTools=db.table<ToolRecord,string>('archiveTools')
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
export const daysLeft=(row:Trash,now=Date.now())=>Math.max(0,Math.ceil((Date.parse(row.deletedAt)+retentionDays*86400000-now)/86400000))
export async function purgeExpired(now=Date.now()){await archiveTools.where('kind').equals('trash').filter(r=>r.kind==='trash'&&daysLeft(r,now)===0).delete()}
export async function trashContacts(ids:string[]){
  return db.transaction('rw',cards,networking,archiveTools,async()=>{
    const rows=(await cards.bulkGet([...new Set(ids)])).filter(c=>c!==undefined)
    const relations=await networking.where('cardId').anyOf(rows.map(c=>c.id)).toArray()
    const grouped=new Map<string,NetworkRecord[]>()
    for(const r of relations)if('cardId' in r){const items=grouped.get(r.cardId)??[];items.push(r);grouped.set(r.cardId,items)}
    const removed:Trash[]=rows.map(card=>({id:'trash:'+card.id,kind:'trash',card,relations:grouped.get(card.id)??[],deletedAt:new Date().toISOString()}))
    await archiveTools.bulkAdd(removed);await networking.bulkDelete(relations.map(r=>r.id));await cards.bulkDelete(rows.map(c=>c.id));return removed.map(r=>r.id)
  })
}
export async function restoreTrash(ids:string[]){
  await db.transaction('rw',cards,networking,archiveTools,async()=>{
    const unique=[...new Set(ids)]
    const rows=(await archiveTools.bulkGet(unique)).filter((r):r is Trash=>r?.kind==='trash')
    if(rows.length!==unique.length)throw new Error('Removed or expired record')
    if(await networking.count()+rows.reduce((sum,r)=>sum+r.relations.length,0)>networkLimit)throw new Error('Relation limit')
    for(const r of rows){
      if(await cards.get(r.card.id)||daysLeft(r)===0)throw new Error('Restore conflict or expiry')
      for(const rel of r.relations){
        if(!('cardId' in rel)||rel.cardId!==r.card.id||rel.kind==='link'&&rel.id!=='link:'+rel.eventId+':'+r.card.id||await networking.get(rel.id))throw new Error('Relation conflict')
        if('eventId' in rel&&rel.eventId&&(await networking.get(rel.eventId))?.kind!=='event')throw new Error('Missing event')
      }
      await cards.add(r.card);await networking.bulkAdd(r.relations);await archiveTools.delete(r.id)
    }
  })
}
export type Undo={before:Card[];after:Card[];beforeRelations:NetworkRecord[];afterRelations:NetworkRecord[];expires:number}
let last:Undo|undefined
let undoTimer:ReturnType<typeof setTimeout>|undefined
export function registerUndo(next:Undo){last=next;clearTimeout(undoTimer);undoTimer=setTimeout(()=>{last=undefined},Math.max(0,next.expires-Date.now()))}
export async function applyPlans(plans:{before:Card[];after:Card}[]){
  const all=plans.flatMap(p=>p.before),ids=all.map(c=>c.id)
  if(all.length>200||all.reduce((sum,c)=>sum+(c.photos??[]).reduce((n,p)=>n+p.length,0),0)>20*1024*1024)throw new Error('Undo capacity exceeded; select smaller batches')
  if(new Set(ids).size!==ids.length||plans.some(p=>!p.before.some(c=>c.id===p.after.id)))throw new Error('Overlapping plans')
  const next=await db.transaction('rw',cards,networking,async()=>{
    const current=await cards.bulkGet(ids);if(!same(current,all))throw new Error('Stale plan')
    const beforeRelations=await networking.where('cardId').anyOf(ids).toArray()
    for(const p of plans){for(const c of p.before)if(c.id!==p.after.id){await moveContactLinks(c.id,p.after.id);await cards.delete(c.id)}await cards.put(cardSchema.parse(p.after))}
    const after=plans.map(p=>p.after),afterRelations=await networking.where('cardId').anyOf(ids).toArray()
    return {before:all,after,beforeRelations,afterRelations,expires:Date.now()+60000}
  })
  registerUndo(next)
}
export async function undoPlans(){
  const op=last;if(!op||op.expires<Date.now())throw new Error('Expired undo')
  await db.transaction('rw',cards,networking,archiveTools,async()=>{
    const ids=op.before.map(c=>c.id),current=await cards.bulkGet(ids)
    if(!same(current,ids.map(id=>op.after.find(c=>c.id===id)))||(await archiveTools.bulkGet(ids.map(id=>'trash:'+id))).some(Boolean))throw new Error('Newer changes')
    const relations=await networking.where('cardId').anyOf(ids).toArray()
    const reserved=new Set((await archiveTools.where('kind').equals('trash').toArray()).flatMap(r=>r.kind==='trash'?r.relations.map(x=>x.id):[]))
    if(op.beforeRelations.some(r=>reserved.has(r.id)))throw new Error('Newer relations')
    if(!same(relations,op.afterRelations))throw new Error('Newer relations')
    await networking.bulkDelete(relations.map(r=>r.id));await cards.bulkPut(op.before);await networking.bulkAdd(op.beforeRelations)
  });last=undefined;clearTimeout(undoTimer)
}
