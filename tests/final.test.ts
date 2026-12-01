import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import {beforeEach,describe,expect,it} from 'vitest'
import {cards,db,newCard,normalizePhone,dialablePhone} from '../src/services/cards'
import {archiveTools,trashContacts,applyPlans,undoPlans,restoreTrash,type Trash} from '../src/services/archive-store'
import {networking,saveNetwork,linkContact} from '../src/services/networking-store'
import {newMeta,type NetworkRecord} from '../src/services/networking-contract'
import {personalCards,savePersonal} from '../src/services/my-card-store'
import {newPersonal} from '../src/services/my-card-contract'
import {backupFile,fingerprint,previewRestore,createBackup,backupMeta} from '../src/services/backup'
import {restoreFull,readFullRestoreFile} from '../src/services/export'
import {health,mergePlan} from '../src/services/contact-health'
import {insights} from '../src/services/insights'
const contact=()=>({...newCard(),fullName:'Synthetic Contact',company:'Synthetic Company',emailAddresses:['example@example.test'],photos:['data:image/jpeg;base64,YWJj']})
const follow=(cardId:string):NetworkRecord=>({...newMeta(),kind:'follow',cardId,title:'Synthetic follow',type:'other',date:'2026-12-01',note:'',status:'pending'})
async function clear(){await db.transaction('rw',cards,networking,archiveTools,personalCards,async()=>{await cards.clear();await networking.clear();await archiveTools.clear();await personalCards.clear()})}
describe('R1-FINAL isolated data integrity',()=>{
 beforeEach(clear)
 it('round trips all persisted module records and derived metrics in a clean database',async()=>{
  const a=contact(),b=contact();await cards.bulkAdd([a,b])
  const p=newPersonal();p.label='Synthetic profile';p.contact.fullName='Synthetic Profile';p.profileImage='data:image/png;base64,YWJj';p.companyLogo='data:image/png;base64,YWJj';await savePersonal(p)
  const event=await saveNetwork({...newMeta(),kind:'event',name:'Synthetic Fair',type:'fair',start:'2026-11-30',location:'',note:'',status:'active',collecting:true})
  await linkContact(a.id,event.id);await linkContact(b.id,event.id)
  await saveNetwork(follow(a.id));await saveNetwork(follow(b.id))
  await saveNetwork({...newMeta(),kind:'interaction',cardId:b.id,channel:'meeting',at:new Date().toISOString(),note:'Synthetic note'})
  await saveNetwork({...newMeta(),kind:'template',name:'Synthetic',category:'general',channel:'email',language:'tr',subject:'Hello',body:'Hello',favorite:true})
  await trashContacts([b.id]);await archiveTools.add({id:crypto.randomUUID(),kind:'list',name:'Synthetic list',filters:{email:'yes'},favorite:true});await archiveTools.add({id:crypto.randomUUID(),kind:'ignore',key:'synthetic',})
  const capture=async()=>({records:await cards.toArray(),personal:await personalCards.toArray(),network:await networking.toArray(),tools:await archiveTools.toArray()})
  const before=await capture(),score=health(before.records).score,stats=insights(before.records,before.network)
  const file=backupFile(before.records,new Date(),before.personal,before.network,before.tools),parsed=await readFullRestoreFile(file)
  await clear();await restoreFull(parsed.records,parsed.personal,parsed.network,parsed.tools)
  const after=await capture()
  expect(await fingerprint(after.records,after.personal,after.network,after.tools)).toEqual(await fingerprint(before.records,before.personal,before.network,before.tools))
  expect(health(after.records).score).toBe(score);expect(insights(after.records,after.network)).toEqual(stats)
  await restoreTrash(['trash:'+b.id]);expect(await cards.get(b.id)).toEqual(b);expect(await networking.where('cardId').equals(b.id).count()).toBe(3)
 })
 it('rejects undo if absorbed identity has since been restored and trashed',async()=>{
  const a=contact(),b=contact();await cards.bulkAdd([a,b]);await applyPlans([{before:[a,b],after:mergePlan(a,b)}])
  await restoreFull([b],[]);await trashContacts([b.id]);await expect(undoPlans()).rejects.toThrow('Newer changes')
  expect(await cards.get(b.id)).toBeUndefined();expect(await archiveTools.get('trash:'+b.id)).toBeDefined()
 })
 it('skips invalid trash relations and reserves valid trashed relation IDs across restore',async()=>{
  const a=contact(),b=contact();await cards.add(a)
  const f=follow(b.id),trash:Trash={id:'trash:'+b.id,kind:'trash',card:b,deletedAt:new Date().toISOString(),relations:[f,f]}
  expect((await restoreFull([],[],[],[trash])).toolSkipped).toBe(1)
  expect((await restoreFull([],[],[],[{...trash,relations:[f]}])).toolAdded).toBe(1)
  expect((await restoreFull([],[],[{...f,cardId:a.id} as NetworkRecord])).networkSkipped).toBe(1)
  expect(await previewRestore([b])).toMatchObject({added:0,skipped:1});await restoreTrash([trash.id]);expect(await networking.get(f.id)).toEqual(f)
 })
 it('rejects oversized backup before changing successful snapshot',async()=>{const before=await backupMeta.get('snapshot');await expect(createBackup(Array.from({length:25001},()=>newCard()))).rejects.toThrow('Backup size');expect(await backupMeta.get('snapshot')).toEqual(before)})
 it('rejects stale profile and relationship revisions',async()=>{
 const a=contact();await cards.add(a);const p=newPersonal();p.label='Profile';p.contact.fullName='Synthetic';const saved=await savePersonal(p)
 const stale={...saved,updatedAt:'2020-01-01T00:00:00.000Z'};await expect(savePersonal(stale)).rejects.toThrow('Stale profile')
 const f=await saveNetwork(follow(a.id));await expect(saveNetwork({...f,updatedAt:'2020-01-01T00:00:00.000Z'})).rejects.toThrow('Stale relation')
 await personalCards.delete(saved.id);await expect(savePersonal(saved,true)).rejects.toThrow('Stale profile');await networking.delete(f.id);await expect(saveNetwork(f,true)).rejects.toThrow('Stale relation')
 })
 it('preserves phone extensions and disables ambiguous quick dial actions',()=>{expect(normalizePhone('+1 202 555 0142 ext 123')).toBe('+12025550142 ext 123');expect(dialablePhone('+1 202 555 0142 ext 123',true)).toBeUndefined();expect(dialablePhone('+1 202 555 0142 ext 123')).toBeUndefined();expect(dialablePhone('+1 202 555 0142',true)).toBe('+12025550142')})
 it('upgrades v1 database without losing card photo or identity',async()=>{
  const legacy=contact();db.close();await db.delete()
  const old=new Dexie('kartvizit');old.version(1).stores({cards:'id, createdAt, company, isFavorite, *tags'});await old.table('cards').add(legacy);old.close()
  await db.open();expect(await cards.get(legacy.id)).toEqual(legacy);expect(db.verno).toBe(6);expect(await archiveTools.count()).toBe(0);expect(await db.table('workflowTemplates').count()).toBe(0)
 })
})

it.each([100,1000,5000,10000])('R1-FINAL synthetic transfer and backup benchmark %i',async n=>{
 const {parseVcf,parseCsv,mapRows}=await import('../src/services/contact-bridge')
 const {vcard,csv}=await import('../src/services/file-contract')
 const data=Array.from({length:n},(_,i)=>({...newCard(),fullName:'Synthetic '+i,emailAddresses:['p'+i+'@example.test']}))
 const start=performance.now(),vcf=vcard(data),vout=parseVcf(vcf),vms=performance.now()-start
 expect(vout.contacts).toHaveLength(n)
 const cstart=performance.now(),rows=parseCsv(csv(data)),mapped=mapRows(rows,['firstName','lastName','fullName','company','department','jobTitle','phone','email','website','street','ignore','notes','tags'],true,'csv'),cms=performance.now()-cstart
 expect(mapped.contacts).toHaveLength(n)
 const bstart=performance.now(),file=backupFile(data),parsed=await readFullRestoreFile(file),bms=performance.now()-bstart
 expect(parsed.records).toHaveLength(n)
 const hstart=performance.now();const hashes=await fingerprint(data);expect(Object.keys(hashes)).toHaveLength(n)
 process.stdout.write('R1 transfer '+n+' vcf export/import '+Math.round(vms)+' csv export/import '+Math.round(cms)+' backup encode/decode '+Math.round(bms)+' fingerprint '+Math.round(performance.now()-hstart)+' ms\n')
},60000)
