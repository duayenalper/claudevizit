import {db,cards} from './cards'
import {networkSchema,networkLimit,localInstant,newMeta,type NetworkRecord,type EventLink,type EventRecord} from './networking-contract'
export const networking=db.table<NetworkRecord,string>('networking')
export async function saveNetwork(input:NetworkRecord,expectedExists?:boolean){
  const row=networkSchema.parse({...input,updatedAt:new Date().toISOString()})
  if(row.kind==='template'&&row.id.startsWith('system:'))throw new Error('Built-in template')
  if(row.kind==='event'&&row.end&&row.end<row.start)throw new Error('date')
  if(row.kind==='follow'&&row.time)localInstant(row.date,row.time)
  await db.transaction('rw',cards,networking,async()=>{
    const existing=await networking.get(row.id)
    if(existing&&existing.kind!==row.kind)throw new Error('record type')
    if(expectedExists!==undefined&&!!existing!==expectedExists||existing&&existing.updatedAt!==input.updatedAt)throw new Error('Stale relation')
    if(!existing&&await networking.count()>=networkLimit)throw new Error('limit')
    if(row.kind==='link'&&row.id!=='link:'+row.eventId+':'+row.cardId)throw new Error('link ID')
    if('cardId' in row&&!await cards.get(row.cardId))throw new Error('missing contact')
    if('eventId' in row&&row.eventId&&(await networking.get(row.eventId))?.kind!=='event')throw new Error('missing event')
    if(row.kind==='event'){
      if(row.status==='completed')row.collecting=false
      if(row.collecting)await networking.where('kind').equals('event').modify(other=>{if(other.kind==='event'&&other.id!==row.id&&other.collecting){other.collecting=false;other.updatedAt=row.updatedAt}})
    }
    await networking.put(row)
  })
  return row
}
export async function linkContact(cardId:string,eventId:string){
  const id='link:'+eventId+':'+cardId
  const existing=await networking.get(id);if(existing?.kind==='link')return
  const row:EventLink={...newMeta(),id,kind:'link',cardId,eventId}
  await saveNetwork(row)
}
export async function linkInTransaction(cardId:string,eventId:string){
  const event=await networking.get(eventId)
  if(event?.kind!=='event'||event.status!=='active')throw new Error('Event no longer active')
  const id='link:'+eventId+':'+cardId
  if(!await networking.get(id)){if(await networking.count()>=networkLimit)throw new Error('limit');await networking.put({...newMeta(),id,kind:'link',cardId,eventId})}
}
export async function deleteContacts(ids:string[]|undefined){
  await db.transaction('rw',cards,networking,async()=>{
    if(ids){await networking.where('cardId').anyOf(ids).delete();await cards.bulkDelete(ids)}
    else{await networking.filter(row=>'cardId' in row).delete();await cards.clear()}
  })
}
export const eventsOf=(rows:NetworkRecord[])=>rows.filter((r):r is EventRecord=>r.kind==='event')
export async function moveContactLinks(from:string,to:string){
  if(from===to)return
  const rows=await networking.where('cardId').equals(from).toArray()
  for(const row of rows){
    if(row.kind==='link'){await networking.delete(row.id);await linkInTransactionForMerge(to,row)}
    else if(row.kind==='interaction'||row.kind==='follow')await networking.put({...row,cardId:to,updatedAt:new Date().toISOString()})
  }
}
async function linkInTransactionForMerge(cardId:string,row:EventLink){
  const id='link:'+row.eventId+':'+cardId
  const existing=await networking.get(id)
  if(!existing)await networking.put({...row,id,cardId,updatedAt:new Date().toISOString()})
  else if(existing.kind==='link'&&row.createdAt<existing.createdAt)await networking.put({...existing,createdAt:row.createdAt,updatedAt:new Date().toISOString()})
}
