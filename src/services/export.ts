import {archiveTools,toolSchema,daysLeft,type ToolRecord} from './archive-store'
import {networkSchema,networkLimit,localInstant,type NetworkRecord} from './networking-contract'
import {networking} from './networking-store'
import { z } from 'zod'
import { personalSchema,personalLimit,type PersonalCard } from './my-card-contract'
import { personalCards } from './my-card-store'
import { cards, type Card } from './cards'
import { backup, csv, readBackup, parseBackup, rows, vcard, backupSizeLimit, backupCardLimit, type Format } from './file-contract'
export * from './file-contract'

export async function readRestoreFile(file:File) {
  if(file.size>backupSizeLimit) throw new Error('Backup size')
  return readBackup(await file.text())
}

export async function restore(incoming:Card[]) {
  return cards.db.transaction('rw',cards,archiveTools,async()=>{
    const existing=await cards.bulkGet(incoming.map(c=>c.id))
    const trashed=await archiveTools.bulkGet(incoming.map(c=>'trash:'+c.id))
    const fresh=incoming.filter((_,index)=>!existing[index]&&!trashed[index])
    await cards.bulkAdd(fresh)
    return {added:fresh.length,skipped:incoming.length-fresh.length}
  })
}
export async function makeFile(data:Card[], format:Format) {
  const name='claudevizit-'+new Date().toISOString().slice(0,10)+'.'+format
  if(format==='xlsx'){
    const {default:write}=await import('write-excel-file/browser')
    const output=await write(rows(data).map(r=>r.map(value=>({value,type:String})))).toBlob()
    return new File([output],name,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
  }
  const [value,type]=format==='csv'?[csv(data),'text/csv']:format==='vcf'?[vcard(data),'text/vcard']:[backup(data),'application/json']
  const file=new File([value],name,{type})
  if(format==='json'&&(data.length>backupCardLimit||file.size>backupSizeLimit))throw new Error('Backup size')
  return file
}

export async function readFullRestoreFile(file:File){
  if(file.size>backupSizeLimit)throw new Error('Backup size')
  return parseFullBackup(JSON.parse(await file.text()))
}
export function parseFullBackup(value:unknown){
  const records=parseBackup(value)
  const parsed=z.object({personalCards:z.array(personalSchema).max(personalLimit).optional(),networking:z.array(networkSchema).max(networkLimit).optional(),archiveTools:z.array(toolSchema).max(25000).optional()}).parse(value)
  const personal=parsed.personalCards??[]
  if(new Set(personal.map(p=>p.id)).size!==personal.length)throw new Error('Repeated personal IDs')
  const network=parsed.networking??[]
  if(new Set(network.map(r=>r.id)).size!==network.length)throw new Error('Repeated networking IDs')
  const tools=parsed.archiveTools??[]
  if(new Set(tools.map(r=>r.id)).size!==tools.length)throw new Error('Repeated tool IDs')
  return {records,personal,network,tools}
}
export async function restoreFull(incoming:Card[],personal:PersonalCard[],network:NetworkRecord[]=[],tools:ToolRecord[]=[]){
  return cards.db.transaction('rw',cards,personalCards,networking,archiveTools,async()=>{
    const existing=await cards.bulkGet(incoming.map(c=>c.id))
    const existingTrash=await archiveTools.where('kind').equals('trash').toArray()
    const trashed=new Set(existingTrash.flatMap(r=>r.kind==='trash'?[r.card.id]:[]))
    const reservedRelations=new Set(existingTrash.flatMap(r=>r.kind==='trash'?r.relations.map(rel=>rel.id):[]))
    const fresh=incoming.filter((c,i)=>!existing[i]&&!trashed.has(c.id))
    const old=await personalCards.toArray(),ids=new Set(old.map(p=>p.id))
    let hasDefault=old.some(p=>p.isDefault)
    const newProfiles=personal.filter(p=>!ids.has(p.id)).map(p=>{const isDefault=!hasDefault&&p.isDefault;if(isDefault)hasDefault=true;return {...p,isDefault}})
    if(old.length+newProfiles.length>personalLimit)throw new Error('Personal limit')
    if(!hasDefault&&newProfiles.length)newProfiles[0].isDefault=true
    await cards.bulkAdd(fresh);await personalCards.bulkAdd(newProfiles)
    const current=await networking.toArray(),byId=new Map(current.map(r=>[r.id,r]))
    const cardIds=new Set(await cards.toCollection().primaryKeys())
    let collecting=current.some(r=>r.kind==='event'&&r.collecting),networkAdded=0
    const insert:NetworkRecord[]=[]
    for(const row of network.filter(r=>r.kind==='event')){
      if(byId.has(row.id)||reservedRelations.has(row.id)||row.end&&row.end<row.start)continue
      const accepted={...row,collecting:row.status==='active'&&row.collecting&&!collecting};if(accepted.collecting)collecting=true
      insert.push(accepted);byId.set(row.id,accepted);networkAdded++
    }
    for(const row of network.filter(r=>r.kind!=='event')){
      if(byId.has(row.id)||reservedRelations.has(row.id)||row.id.startsWith('system:'))continue
      if('cardId' in row&&!cardIds.has(row.cardId))continue
      if('eventId' in row&&row.eventId&&byId.get(row.eventId)?.kind!=='event')continue
      if(row.kind==='follow'&&row.time){try{localInstant(row.date,row.time)}catch{continue}}
      if(row.kind==='link'&&row.id!=='link:'+row.eventId+':'+row.cardId)continue
      insert.push(row);byId.set(row.id,row);networkAdded++
    }
    if(current.length+insert.length>networkLimit)throw new Error('Networking limit')
    await networking.bulkAdd(insert)
    let toolAdded=0
    for(const row of tools){if(await archiveTools.get(row.id))continue;if(row.kind==='trash'){if(row.id!=='trash:'+row.card.id||cardIds.has(row.card.id)||trashed.has(row.card.id)||daysLeft(row)===0||new Set(row.relations.map(r=>r.id)).size!==row.relations.length||row.relations.some(r=>!('cardId' in r)||r.cardId!==row.card.id||byId.has(r.id)||reservedRelations.has(r.id)||r.kind==='link'&&r.id!=='link:'+r.eventId+':'+row.card.id||('eventId' in r&&r.eventId&&byId.get(r.eventId)?.kind!=='event')))continue;trashed.add(row.card.id);for(const r of row.relations)reservedRelations.add(r.id)}await archiveTools.add(row);toolAdded++}
    return {added:fresh.length,skipped:incoming.length-fresh.length,personalAdded:newProfiles.length,personalSkipped:personal.length-newProfiles.length,...(network.length?{networkAdded,networkSkipped:network.length-networkAdded}:{}),...(tools.length?{toolAdded,toolSkipped:tools.length-toolAdded}:{})}
  })
}
