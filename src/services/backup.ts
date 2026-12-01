import type {Table} from 'dexie'
import type {ToolRecord} from './archive-store'
import {archiveTools} from './archive-store'
import { cards, db, type Card } from './cards'
import {networking} from './networking-store'
import {personalCards} from './my-card-store'
import type { NetworkRecord } from './networking-contract'
import type { PersonalCard } from './my-card-contract'
import { deliver, backupSizeLimit, backupCardLimit } from './file-contract'

export type BackupSnapshot = { date:string; fingerprints:Record<string,string> }
export type ReminderPreferences = { enabled:boolean; snoozedUntil:number }
export const reminderDefaults:ReminderPreferences = {enabled:true,snoozedUntil:0}
export const reminderThresholds = { added:10, changed:5, days:30, snoozeDays:7 }
const day = 86400000
export const backupMeta = db.table<{id:string; snapshot?:BackupSnapshot; preferences?:ReminderPreferences},string>('backupMeta')

function canonical(value:unknown):unknown {
  if(Array.isArray(value)) return value.map(canonical)
  if(value && typeof value==='object') return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)]))
  return value
}
export async function fingerprint(data:Card[],personal:PersonalCard[]=[],network:NetworkRecord[]=[],tools:ToolRecord[]=[]) {
  const entries:[string,string][]=[]
  for(const [id,card] of [...data.map(c=>[c.id,c] as const),...personal.map(c=>['personal:'+c.id,c] as const),...network.map(c=>['network:'+c.id,c] as const),...tools.map(c=>['tool:'+c.id,c] as const)]){
    const bytes=new TextEncoder().encode(JSON.stringify(canonical(card)))
    const hash=await crypto.subtle.digest('SHA-256',bytes)
    entries.push([id,Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')])
  }
  return Object.fromEntries(entries)
}
export function backupChanges(current:Record<string,string>,snapshot?:BackupSnapshot) {
  const previous=snapshot?.fingerprints??{}
  const added=Object.keys(current).filter(id=>!(id in previous)).length
  const edited=Object.keys(current).filter(id=>id in previous&&current[id]!==previous[id]).length
  const deleted=Object.keys(previous).filter(id=>!(id in current)).length
  return {added,edited,deleted,changed:added+edited+deleted>0}
}
export function shouldRemind(current:Record<string,string>,snapshot:BackupSnapshot|undefined,prefs:ReminderPreferences,now=Date.now()){
  if(!prefs.enabled||prefs.snoozedUntil>now)return false
  const changes=backupChanges(current,snapshot)
  return !snapshot?Object.keys(current).length>0:changes.changed&&(changes.added>=reminderThresholds.added||changes.edited+changes.deleted>=reminderThresholds.changed||now-Date.parse(snapshot.date)>=reminderThresholds.days*day)
}
export function backupFile(data:Card[],date=new Date(),personal:PersonalCard[]=[],network:NetworkRecord[]=[],tools:ToolRecord[]=[]){
  const two=(n:number)=>String(n).padStart(2,'0')
  const stamp=[date.getFullYear(),two(date.getMonth()+1),two(date.getDate())].join('-')+'-'+two(date.getHours())+two(date.getMinutes())
  return new File([JSON.stringify({format:'kartvizit',version:1,cards:data,...(personal.length?{personalCards:personal}:{}),...(network.length?{networking:network}:{}),...(tools.length?{archiveTools:tools}:{})})],'claudevizit-yedek-'+stamp+'.json',{type:'application/json'})
}
export async function createBackup(data:Card[],share=false,personal:PersonalCard[]=[],network:NetworkRecord[]=[],tools:ToolRecord[]=[]){
  const date=new Date()
  if(data.length>backupCardLimit||tools.length>backupCardLimit)throw new Error('Backup size')
  const file=backupFile(data,date,personal,network,tools)
  if(file.size>backupSizeLimit)throw new Error('Backup size')
  const result=await deliver(file,share)
  if(result==='cancelled')return result
  await recordFullBackup(date,data,personal,network,tools)
  return result
}
export async function recordFullBackup(date:Date,data:Card[],personal:PersonalCard[],network:NetworkRecord[],tools:ToolRecord[]){
  return recordBackupFingerprint(date,await fingerprint(data,personal,network,tools))
}
export async function recordBackupFingerprint(date:Date,fingerprints:Record<string,string>){
  await db.transaction('rw',backupMeta,async()=>{
    const existing=await backupMeta.get('snapshot')
    if(!existing?.snapshot||existing.snapshot.date<=date.toISOString())await backupMeta.put({id:'snapshot',snapshot:{date:date.toISOString(),fingerprints}})
  })
}
export async function readFullSnapshot(){
  return db.transaction('r',cards,personalCards,networking,archiveTools,async()=>({data:await cards.toArray(),personal:await personalCards.toArray(),network:await networking.toArray(),tools:await archiveTools.toArray()}))
}
// Bound retained rows before moving a vault snapshot into a worker.
export async function readVaultSnapshot(scope:'full'|'light',limit:number){
 let bytes=1024
 const take=async<T>(table:Table<T,string>,project:(row:T)=>T=(row=>row))=>{
  const result:T[]=[]
  await table.toCollection().each(row=>{const value=project(row);bytes+=new Blob([JSON.stringify(value)]).size+1;if(bytes>limit||result.length>=backupCardLimit)throw new Error('size');result.push(value)})
  return result
 }
 const strip=(c:Card)=>scope==='full'?c:{...c,photos:undefined}
 return db.transaction('r',cards,personalCards,networking,archiveTools,async()=>({
  data:await take(cards,strip),personal:await take(personalCards,p=>scope==='full'?p:{...p,profileImage:undefined,companyLogo:undefined}),network:await take(networking),tools:await take(archiveTools,r=>scope==='light'&&r.kind==='trash'?{...r,card:strip(r.card)}:r)
 }))
}
export async function createFullBackup(share=false){
  const snapshot=await readFullSnapshot()
  return createBackup(snapshot.data,share,snapshot.personal,snapshot.network,snapshot.tools)
}
export async function saveReminder(preferences:ReminderPreferences){
  await backupMeta.put({id:'preferences',preferences})
}
export function snoozeReminder():ReminderPreferences{return {enabled:true,snoozedUntil:Date.now()+reminderThresholds.snoozeDays*day}}
export async function previewRestore(incoming:Card[]){
  return db.transaction('r',cards,archiveTools,async()=>{
    const existing=await cards.bulkGet(incoming.map(c=>c.id))
    const trashed=await archiveTools.bulkGet(incoming.map(c=>'trash:'+c.id))
    const skipped=existing.filter((c,i)=>c||trashed[i]).length
    return {added:incoming.length-skipped,skipped,preserved:await cards.count()}
  })
}
