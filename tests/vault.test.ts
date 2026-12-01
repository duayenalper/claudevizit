import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {seal,unseal,zipPayload,unzipPayload,vaultPlainLimit,vaultFileLimit} from '../src/services/vault-crypto'
import {applicationPayload,contactsPayload,encodePayload,decodePayload,validatePayload} from '../src/services/vault-format'
import {cards,db,newCard} from '../src/services/cards'
import {archiveTools,trashContacts} from '../src/services/archive-store'
import {networking,saveNetwork} from '../src/services/networking-store'
import {newMeta} from '../src/services/networking-contract'
import {personalCards,savePersonal} from '../src/services/my-card-store'
import {newPersonal} from '../src/services/my-card-contract'
import {readFullSnapshot,fingerprint} from '../src/services/backup'
import {restoreFull} from '../src/services/export'
import {zipSync} from 'fflate'
const password='Uzun şifre cümlem ğüşİé 🔒'
describe('P7 vault',()=>{
 it('encrypts Unicode and long passwords, authenticates and randomizes each file',async()=>{
   const data=new TextEncoder().encode('Synthetic private data')
   const pass=password.repeat(8),a=await seal(data,pass),b=await seal(data,pass)
   expect(new Uint8Array(await a.slice(8,36).arrayBuffer())).not.toEqual(new Uint8Array(await b.slice(8,36).arrayBuffer()))
   expect(await unseal(a,pass)).toEqual(data)
   await expect(unseal(a,'wrong password')).rejects.toThrow('authentication')
   const changed=new Uint8Array(await a.arrayBuffer());changed[changed.length-1]^=1;await expect(unseal(new Blob([changed]),pass)).rejects.toThrow('authentication')
   changed[0]=0;await expect(unseal(new Blob([changed]),pass)).rejects.toThrow('format')
 })
 it('bounds ZIP entries and rejects unsupported content',()=>{
   expect(()=>unzipPayload(zipSync({'unexpected.json':new Uint8Array([1])}))).toThrow()
   expect(()=>unzipPayload(zipSync({'vault.json':new Uint8Array([1]),'extra.json':new Uint8Array([2])}))).toThrow()
   expect(()=>decodePayload(encodePayload({version:2}))).toThrow()
   expect(()=>zipPayload(new Uint8Array(vaultPlainLimit+1))).toThrow('size')
 })
 it('validates data before sealing, rejects invalid and empty contacts, and permits empty application vaults',()=>{
   const empty=applicationPayload({data:[],personal:[],network:[],tools:[]},'full')
   expect(validatePayload(empty)).toMatchObject({kind:'application',records:[]})
   expect(()=>validatePayload({...empty,data:{format:'kartvizit',version:1,cards:[{id:'invalid'}]}})).toThrow()
   expect(()=>validatePayload(contactsPayload(''))).toThrow()
   expect(()=>validatePayload({...contactsPayload('BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Test\r\nEND:VCARD\r\n'),scope:'light'})).toThrow()
 })
 it('keeps full data, images and trashed relations; light omits images without mutating original',async()=>{
   await db.transaction('rw',cards,networking,archiveTools,personalCards,async()=>{await cards.clear();await networking.clear();await archiveTools.clear();await personalCards.clear()})
   const a={...newCard(),fullName:'Synthetic',photos:['data:image/jpeg;base64,YWJj']},b={...newCard(),fullName:'Trash',photos:['data:image/jpeg;base64,YWJj']};await cards.bulkAdd([a,b])
   const personal=newPersonal();personal.label='Synthetic';personal.contact.fullName='Synthetic';personal.profileImage='data:image/png;base64,YWJj';await savePersonal(personal)
   await saveNetwork({...newMeta(),kind:'follow',cardId:b.id,title:'Synthetic follow',type:'other',date:'2026-12-01',note:'',status:'pending'})
   await trashContacts([b.id]);const s=await readFullSnapshot()
   const full=decodePayload(await unseal(await seal(encodePayload(applicationPayload(s,'full')),password),password))
   const light=decodePayload(encodePayload(applicationPayload(s,'light')))
   if(full.kind!=='application'||light.kind!=='application')throw new Error('type')
   expect(light.records[0].photos).toBeUndefined();expect(light.personal[0].profileImage).toBeUndefined();expect(s.data[0].photos).toBeDefined()
   await db.transaction('rw',cards,networking,archiveTools,personalCards,async()=>{await cards.clear();await networking.clear();await archiveTools.clear();await personalCards.clear()})
   await restoreFull(full.records,full.personal,full.network,full.tools)
   const restored=await readFullSnapshot();expect(await fingerprint(restored.data,restored.personal,restored.network,restored.tools)).toEqual(await fingerprint(s.data,s.personal,s.network,s.tools))
   await restoreFull(light.records,light.personal,light.network,light.tools);expect((await cards.get(a.id))?.photos).toBeDefined()
 })
 it('rolls back the whole archive when a later relationship write fails',async()=>{
   const card={...newCard(),fullName:'Rollback synthetic'}
   const follow={...newMeta(),kind:'follow' as const,cardId:card.id,title:'Rollback synthetic',type:'other' as const,date:'2026-12-01',note:'',status:'pending' as const}
   const fail=()=>{throw new Error('Synthetic database write failure')}
   const before=await cards.count()
   networking.hook('creating',fail)
   try{await expect(restoreFull([card],[],[follow])).rejects.toThrow()}finally{networking.hook('creating').unsubscribe(fail)}
   expect(await cards.get(card.id)).toBeUndefined()
   expect(await networking.get(follow.id)).toBeUndefined()
   expect(await cards.count()).toBe(before)
 })
 it('keeps raw VCF metadata without archive writes',async()=>{
   const raw='BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Test\r\nX-EXAMPLE:Preserved\r\nEND:VCARD\r\n'
   const before=await cards.count(),decoded=decodePayload(await unseal(await seal(encodePayload(contactsPayload(raw)),password),password))
   expect(decoded.kind).toBe('contacts');if(decoded.kind==='contacts')expect(decoded.vcf).toBe(raw)
   expect(await cards.count()).toBe(before)
 })
 it('rejects oversized encrypted input before key derivation',async()=>{const file=new Blob([new Uint8Array(vaultFileLimit+1)]);await expect(unseal(file,password)).rejects.toThrow('size')})
})

it.each([10,25,50,60,63])('P7 synthetic photo archive approximately %i MiB',async target=>{
 const {randomBytes}=await import('node:crypto')
 const data=Array.from({length:target},(_,i)=>({...newCard(),fullName:'Synthetic '+i,photos:['data:image/jpeg;base64,'+randomBytes(786432).toString('base64')]}))
 const rss=process.memoryUsage().rss,start=performance.now()
 const plain=encodePayload(applicationPayload({data,personal:[],network:[],tools:[]},'full'))
 const marks:Record<string,number>={}
 const archive=await seal(plain,password,s=>{marks[s]=performance.now()})
 const made=performance.now();const decoded=decodePayload(await unseal(archive,password,s=>{marks[s]=performance.now()}));const opened=performance.now()
 if(decoded.kind!=='application')throw new Error('type')
 expect(decoded.records).toEqual(data)
 const restoreStart=performance.now()
 if(target===60){await cards.clear();await restoreFull(decoded.records,[],[],[]);expect(await cards.count()).toBe(data.length);await cards.clear()}
 const end=performance.now()
 process.stdout.write(JSON.stringify({target,plainMiB:plain.length/1048576,encryptedMiB:archive.size/1048576,createMs:Math.round(made-start),compressMs:Math.round(marks.encrypt-marks.compress),encryptMs:Math.round(made-marks.encrypt),openMs:Math.round(opened-made),decryptMs:Math.round(marks.expand-marks.decrypt),expandAndValidateMs:Math.round(opened-marks.expand),restoreMs:target===60?Math.round(end-restoreStart):null,rssDeltaMiB:Math.round((process.memoryUsage().rss-rss)/1048576)})+'\n')
},120000)

it.each([1000,5000,10000,25000])('P7 structured archive with %i synthetic contacts',async count=>{
 const data=Array.from({length:count},(_,i)=>({...newCard(),fullName:'Synthetic '+i,company:'Example'}))
 const start=performance.now(),plain=encodePayload(applicationPayload({data,personal:[],network:[],tools:[]},'light'))
 const archive=await seal(plain,password),made=performance.now()
 const decoded=decodePayload(await unseal(archive,password))
 if(decoded.kind!=='application')throw new Error('type')
 expect(decoded.records).toEqual(data)
 process.stdout.write(JSON.stringify({count,plainMiB:plain.length/1048576,encryptedMiB:archive.size/1048576,createMs:Math.round(made-start),openMs:Math.round(performance.now()-made)})+'\n')
},120000)
