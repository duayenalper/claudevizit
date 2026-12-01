import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {picker,pickerFields,type ContactPicker} from '../src/services/platform-capabilities'
import {pickedContacts} from '../src/services/contact-picker'
import {classifyIncoming,prepareIncoming,listIncoming,enqueueIncoming,takeIncoming,receiveShare,pendingTTL} from '../src/services/incoming-share'
import {readBackup,backup} from '../src/services/file-contract'
import {portableCard} from '../src/services/transfer-contract'
import {insights} from '../src/services/insights'
import {bridgeFile} from '../src/services/contact-bridge'
describe('P9 contact picker',()=>{
 it('detects API, queries only supported needed fields and never requests icon',async()=>{const api:ContactPicker={getProperties:async()=>['name','tel','icon','address'],select:async()=>[]};const n={contacts:api} as Navigator&{contacts:ContactPicker};expect(picker(n,true,true)).toBe(api);expect(picker(n,false,true)).toBeUndefined();expect(picker({} as Navigator,true,true)).toBeUndefined();expect(await pickerFields(api)).toEqual(['name','tel','address'])})
 it('maps multiple fields without guessing company, type or name and persists source',async()=>{const result=pickedContacts([{name:['Çağrı Işık'],tel:['+905551234567','+12025550142'],email:['a@example.test','b@example.test'],address:[{addressLine:['Synthetic street'],city:'Ankara',country:'TR',postalCode:'06000'}]},{email:['unnamed@example.test']},{}]);expect(result.invalid).toBe(1);expect(result.contacts[0].card).toMatchObject({fullName:'Çağrı Işık',firstName:'',company:'',importSource:'picker',sourceType:'manual',ocrConfidence:null,phoneNumbers:[{number:'+905551234567',kind:'other'},{number:'+12025550142',kind:'other'}],emailAddresses:['a@example.test','b@example.test']});expect(result.contacts[1].card.fullName).toBe('');const cards=result.contacts.map(c=>c.card);expect(readBackup(backup(cards))).toEqual(cards);expect(insights(cards,[]).sources.picker).toBe(2);expect(portableCard(cards[0]).importSource).toBeUndefined();expect(await (await bridgeFile(result.contacts,'vcf')).text()).toContain('Çağrı Işık')})
})
describe('P9 incoming queue',()=>{
 it.each([['a.vcf','text/vcard','BEGIN:VCARD\nVERSION:3.0\nFN:Sample\nEND:VCARD','bridge'],['a.csv','text/csv','Name,Email\nSample,a@example.test','bridge'],['a.json','application/json','{"format":"kartvizit","version":1,"cards":[]}','json'],['a.txt','text/plain','Name: Sample','text'],['a.cvault','application/octet-stream','CVAULT01'+'x'.repeat(50),'vault']])('classifies %s',async(name,mime,body,kind)=>expect(await classifyIncoming(new File([body],name,{type:mime}))).toBe(kind))
 it('rejects mismatched types and empty payloads',async()=>{await expect(classifyIncoming(new File(['not image'],'a.png',{type:'image/png'}))).rejects.toThrow();await expect(classifyIncoming(new File(['BEGIN:VCARD'],'a.vcf',{type:'image/png'}))).rejects.toThrow();await expect(prepareIncoming(new FormData())).rejects.toThrow();const f=new FormData();f.set('text','x'.repeat(131073));await expect(prepareIncoming(f)).rejects.toThrow('size')})
 it('separate file and text, expiry, atomic consume and no repeat',async()=>{const now=Date.now(),f=new FormData();f.set('text','Private synthetic');f.append('files',new File(['Name,Email'],'a.csv',{type:'text/csv'}));const items=await prepareIncoming(f,now);await enqueueIncoming(items,now);expect((await listIncoming(now)).length).toBe(2);expect((await takeIncoming([items[0].id],now)).length).toBe(1);expect((await takeIncoming([items[0].id],now)).length).toBe(0);expect(await listIncoming(now+pendingTTL)).toEqual([])})
 it('handles multipart POST locally and redirects with status only',async()=>{const f=new FormData();f.set('text','Synthetic private email a@example.test');const r=await receiveShare(new Request('https://example.test/claudevizit/share-target/',{method:'POST',body:f}),'https://example.test/claudevizit/');expect(r.status).toBe(303);expect(r.headers.get('location')).toBe('https://example.test/claudevizit/?incoming=ready');const rows=await listIncoming();expect(rows[0].text).toContain('a@example.test');await takeIncoming(rows.map(i=>i.id));expect(await listIncoming()).toEqual([])})
})

it('P9 synthetic 10 MiB pending payload measurement and bounded queue',async()=>{
 const before=process.memoryUsage().rss,start=performance.now(),form=new FormData()
 const file=new File(['Name,Email\n'+('Synthetic,'+'a'.repeat(400)+'@example.test\n').repeat(25000)],'large.csv',{type:'text/csv'})
 form.append('files',file)
 const items=await prepareIncoming(form);await enqueueIncoming(items);const elapsed=performance.now()-start
 expect((await listIncoming())[0].blob?.size).toBe(file.size)
 const open=performance.now();expect((await takeIncoming([items[0].id]))[0].blob?.size).toBe(file.size)
 process.stdout.write('P9 pending '+(file.size/1048576).toFixed(2)+' MiB enqueue '+elapsed.toFixed(1)+' ms take '+(performance.now()-open).toFixed(1)+' ms RSS delta '+((process.memoryUsage().rss-before)/1048576).toFixed(1)+' MiB\n')
 const over=new FormData();for(let i=0;i<9;i++)over.append('files',new File(['X'],'x.txt',{type:'text/plain'}))
 await expect(prepareIncoming(over)).rejects.toThrow('limit')
})
