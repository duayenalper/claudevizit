import { cards, db, type Card } from './cards'
import type { NetworkRecord } from './networking-contract'
import type { PersonalCard } from './my-card-contract'
import { backup, deliver } from './file-contract'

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
export async function fingerprint(data:Card[],personal:PersonalCard[]=[],network:NetworkRecord[]=[]) {
  const entries:[string,string][]=[]
  for(const [id,card] of [...data.map(c=>[c.id,c] as const),...personal.map(c=>['personal:'+c.id,c] as const),...network.map(c=>['network:'+c.id,c] as const)]){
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
export function backupFile(data:Card[],date=new Date(),personal:PersonalCard[]=[],network:NetworkRecord[]=[]){
  const two=(n:number)=>String(n).padStart(2,'0')
  const stamp=[date.getFullYear(),two(date.getMonth()+1),two(date.getDate())].join('-')+'-'+two(date.getHours())+two(date.getMinutes())
  return new File([personal.length||network.length?JSON.stringify({...JSON.parse(backup(data)),...(personal.length?{personalCards:personal}:{}),...(network.length?{networking:network}:{})}):backup(data)],'claudevizit-yedek-'+stamp+'.json',{type:'application/json'})
}
export async function createBackup(data:Card[],share=false,personal:PersonalCard[]=[],network:NetworkRecord[]=[]){
  const date=new Date()
  const file=backupFile(data,date,personal,network)
  const result=await deliver(file,share)
  if(result==='cancelled')return result
  const fingerprints=await fingerprint(data,personal,network)
  await db.transaction('rw',backupMeta,async()=>{
    const existing=await backupMeta.get('snapshot')
    if(!existing?.snapshot||existing.snapshot.date<=date.toISOString())await backupMeta.put({id:'snapshot',snapshot:{date:date.toISOString(),fingerprints}})
  })
  return result
}
export async function saveReminder(preferences:ReminderPreferences){
  await backupMeta.put({id:'preferences',preferences})
}
export function snoozeReminder():ReminderPreferences{return {enabled:true,snoozedUntil:Date.now()+reminderThresholds.snoozeDays*day}}
export async function previewRestore(incoming:Card[]){
  return db.transaction('r',cards,async()=>{
    const existing=await cards.bulkGet(incoming.map(c=>c.id))
    const skipped=existing.filter(Boolean).length
    return {added:incoming.length-skipped,skipped,preserved:await cards.count()}
  })
}
