import {networkSchema,networkLimit,localInstant,type NetworkRecord} from './networking-contract'
import {networking} from './networking-store'
import { z } from 'zod'
import { personalSchema,personalLimit,type PersonalCard } from './my-card-contract'
import { personalCards } from './my-card-store'
import { cards, type Card } from './cards'
import { backup, csv, readBackup, rows, vcard, type Format } from './file-contract'
export * from './file-contract'

export async function readRestoreFile(file:File) {
  if(file.size>50*1024*1024) throw new Error('Backup size')
  return readBackup(await file.text())
}

export async function restore(incoming:Card[]) {
  return cards.db.transaction('rw',cards,async()=>{
    const existing=await cards.bulkGet(incoming.map(c=>c.id))
    const fresh=incoming.filter((_,index)=>!existing[index])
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
  return new File([value],name,{type})
}

export async function readFullRestoreFile(file:File){
  if(file.size>50*1024*1024)throw new Error('Backup size')
  const text=await file.text()
  const records=readBackup(text)
  const parsed=z.object({personalCards:z.array(personalSchema).max(personalLimit).optional(),networking:z.array(networkSchema).max(networkLimit).optional()}).parse(JSON.parse(text))
  const personal=parsed.personalCards??[]
  if(new Set(personal.map(p=>p.id)).size!==personal.length)throw new Error('Repeated personal IDs')
  const network=parsed.networking??[]
  if(new Set(network.map(r=>r.id)).size!==network.length)throw new Error('Repeated networking IDs')
  return {records,personal,network}
}
export async function restoreFull(incoming:Card[],personal:PersonalCard[],network:NetworkRecord[]=[]){
  return cards.db.transaction('rw',cards,personalCards,networking,async()=>{
    const existing=await cards.bulkGet(incoming.map(c=>c.id))
    const fresh=incoming.filter((_,i)=>!existing[i])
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
      if(byId.has(row.id)||row.end&&row.end<row.start)continue
      const accepted={...row,collecting:row.status==='active'&&row.collecting&&!collecting};if(accepted.collecting)collecting=true
      insert.push(accepted);byId.set(row.id,accepted);networkAdded++
    }
    for(const row of network.filter(r=>r.kind!=='event')){
      if(byId.has(row.id)||row.id.startsWith('system:'))continue
      if('cardId' in row&&!cardIds.has(row.cardId))continue
      if('eventId' in row&&row.eventId&&byId.get(row.eventId)?.kind!=='event')continue
      if(row.kind==='follow'&&row.time){try{localInstant(row.date,row.time)}catch{continue}}
      if(row.kind==='link'&&row.id!=='link:'+row.eventId+':'+row.cardId)continue
      insert.push(row);byId.set(row.id,row);networkAdded++
    }
    if(current.length+insert.length>networkLimit)throw new Error('Networking limit')
    await networking.bulkAdd(insert)
    return {added:fresh.length,skipped:incoming.length-fresh.length,personalAdded:newProfiles.length,personalSkipped:personal.length-newProfiles.length,...(network.length?{networkAdded,networkSkipped:network.length-networkAdded}:{})}
  })
}
