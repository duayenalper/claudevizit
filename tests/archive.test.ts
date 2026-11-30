import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {newCard,cards,db} from '../src/services/cards'
import {health,duplicateCandidates,standardize,mergePlan} from '../src/services/contact-health'
import {archiveTools,trashContacts,restoreTrash,applyPlans,undoPlans,purgeExpired} from '../src/services/archive-store'
import {networking,saveNetwork} from '../src/services/networking-store'
import {newMeta} from '../src/services/networking-contract'
import {filterArchive,groupsOf,sortArchive} from '../src/services/archive-filters'
import {parseVcf,normalizeOriginalVcf} from '../src/services/contact-bridge'
import {backupFile} from '../src/services/backup'
import {readFullRestoreFile,restoreFull} from '../src/services/export'
const person=()=>({...newCard(),fullName:'Çağrı Örnek',company:'Example',phoneNumbers:[{kind:'work' as const,number:'+12025550142'}],emailAddresses:['fake@example.test']})
describe('P5',()=>{
it('empty and healthy archive; missing email alone is not penalized',()=>{expect(health([]).score).toBeNull();expect(health([{...person(),emailAddresses:[]}]).score).toBe(100)})
it('classifies shared identity and conflicting names conservatively',()=>{const a=person(),b=person(),c={...person(),fullName:'Other'};expect(duplicateCandidates([a,b]).candidates[0].level).toBe('high');expect(duplicateCandidates([a,c]).candidates[0].level).toBe('possible');expect(health([a,b]).score).toBe(83)})
it('preserves original VCF metadata during conservative normalization',()=>{const raw='BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Synthetic Person\r\nitem1.TEL;TYPE=HOME:+1 (202) 555-0142\r\nitem1.X-ABLabel:Custom\r\nX-SYNTHETIC:metadata\r\nEND:VCARD\r\n';const c=parseVcf(raw).contacts[0],next=normalizeOriginalVcf(c,standardize);expect(next.raw).toContain('item1.TEL;TYPE=HOME:+12025550142');expect(next.raw).toContain('item1.X-ABLabel:Custom');expect(next.raw).toContain('X-SYNTHETIC:metadata')})
it('does not guess country or lowercase email local part',()=>{const c={...person(),phoneNumbers:[{kind:'work' as const,number:' 020 123 4567 '}],emailAddresses:[' User@Example.test ','User@example.test']};expect(standardize(c).phoneNumbers[0].number).toBe('020 123 4567');expect(standardize(c).emailAddresses).toHaveLength(1);expect(standardize(c).emailAddresses[0]).toContain('User')})
it('only ignores unchanged matching snapshots and never creates transitive groups',()=>{const a=person(),b=person(),c={...person(),emailAddresses:['different@example.test'],phoneNumbers:[{number:'+442079460958',kind:'work' as const}]};const before=duplicateCandidates([a,b]).candidates[0];expect(duplicateCandidates([a,b],new Set([before.key])).candidates).toHaveLength(0);expect(duplicateCandidates([a,{...b,company:'Other'}],new Set([before.key])).candidates).toHaveLength(1);expect(duplicateCandidates([a,b,c]).candidates.filter(x=>x.level==='high')).toHaveLength(1);expect(duplicateCandidates([a,{...c,fullName:'Different'}]).candidates[0].level).toBe('weak')})
it('combines filters and groups without mutating cards',()=>{const a=person(),b={...person(),company:' example ',isFavorite:true};expect(groupsOf([a,b],'company',[])[0].cards).toHaveLength(2);expect(filterArchive([a,b],{company:'Example',favorite:'yes'},[])).toEqual([b]);expect(sortArchive([a,b],'az',[])).toHaveLength(2)})
it('moves relationships to trash, restores, merges and undoes, rejects stale undo',async()=>{
 await db.transaction('rw',cards,networking,archiveTools,async()=>{await cards.clear();await networking.clear();await archiveTools.clear()})
 const a=person(),b=person();await cards.bulkAdd([a,b]);const f={...newMeta(),kind:'follow' as const,cardId:b.id,title:'Follow',type:'other' as const,date:'2026-12-01',note:'',status:'pending' as const};await saveNetwork(f)
 const ids=await trashContacts([b.id]);expect(await cards.get(b.id)).toBeUndefined();expect(await networking.get(f.id)).toBeUndefined();const full=await readFullRestoreFile(backupFile([a],new Date(),[],[],await archiveTools.toArray()));expect(full.tools).toHaveLength(1)
 await restoreTrash(ids);expect(await cards.get(b.id)).toEqual(b);expect((await networking.get(f.id))?.kind).toBe('follow')
 await applyPlans([{before:[a,b],after:mergePlan(a,b)}]);expect(await cards.get(b.id)).toBeUndefined();expect((await networking.where('cardId').equals(a.id).toArray())).toHaveLength(1)
 await undoPlans();expect(await cards.get(b.id)).toEqual(b)
 await applyPlans([{before:[a,b],after:mergePlan(a,b)}]);await cards.update(a.id,{notes:'newer'});await expect(undoPlans()).rejects.toThrow()
 await archiveTools.clear();await cards.clear();await networking.clear();await restoreFull(full.records,full.personal,full.network,full.tools);expect(await cards.get(b.id)).toBeUndefined();expect(await archiveTools.count()).toBe(1)
 await purgeExpired(Date.now()+31*86400000);expect(await archiveTools.count()).toBe(0)
})
it.each([100,1000,5000,10000])('measures synthetic analysis at %i',n=>{const data=Array.from({length:n},(_,i)=>({...newCard(),fullName:'Synthetic '+i,emailAddresses:['p'+i+'@example.test']}));const start=performance.now();expect(health(data).score).toBe(100);const analysis=performance.now()-start;const t=performance.now();expect(filterArchive(data,{email:'yes'},[])).toHaveLength(n);groupsOf(data,'company',[]);process.stdout.write('P5 benchmark '+n+' analysis ms '+Math.round(analysis)+' filter/group ms '+Math.round(performance.now()-t)+'\n')})
})

it.each([100,1000,5000,10000])('measures synthetic bulk storage %i',async n=>{
  await db.transaction('rw',cards,networking,archiveTools,async()=>{await cards.clear();await networking.clear();await archiveTools.clear()})
  const data=Array.from({length:n},(_,i)=>({...newCard(),fullName:'Storage '+i,emailAddresses:['p'+i+'@example.test']}))
  await cards.bulkAdd(data)
  const stamp=performance.now()
  await db.transaction('rw',cards,async()=>{await cards.bulkPut(data.map(c=>({...c,isFavorite:true})))})
  const edited=performance.now()
  const ids=await trashContacts(data.map(c=>c.id))
  const removed=performance.now()
  expect(await cards.count()).toBe(0)
  await restoreTrash(ids)
  expect(await cards.count()).toBe(n)
  process.stdout.write('P5 storage '+n+' update '+Math.round(edited-stamp)+' trash '+Math.round(removed-edited)+' restore '+Math.round(performance.now()-removed)+' ms\n')
},60000)
