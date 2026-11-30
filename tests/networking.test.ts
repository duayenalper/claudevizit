import 'fake-indexeddb/auto'
import {describe,expect,it} from 'vitest'
import ICAL from 'ical.js'
import {builtins,renderTemplate,valuesFor,whatsappLink,emailLink,followGroup,dateOffset,localDate,localInstant,monthOffset,newMeta,type Follow,type EventRecord,type Interaction,type Template} from '../src/services/networking-contract'
import {calendarContent} from '../src/services/calendar'
import {networking,saveNetwork,linkContact,deleteContacts,moveContactLinks} from '../src/services/networking-store'
import {cards,db,newCard} from '../src/services/cards'
import {newPersonal} from '../src/services/my-card-contract'
import {backupFile,fingerprint,backupChanges} from '../src/services/backup'
import {readFullRestoreFile,restoreFull} from '../src/services/export'
const contact=()=>({...newCard(),firstName:'Çağrı',lastName:'Örnek',fullName:'Çağrı Örnek',phoneNumbers:[{number:'+12025550142',kind:'work' as const}],emailAddresses:['sample@example.test']})
const follow=(cardId:string,patch:Partial<Follow>={}):Follow=>({...newMeta(),kind:'follow',cardId,title:'Teklif takibi, örnek; görüşme',type:'offer',date:'2026-11-30',note:'Satır 1\nSatır 2, örnek; not',status:'pending',...patch})
const event=():EventRecord=>({...newMeta(),kind:'event',name:'Sentetik Fuar',type:'fair',start:'2026-11-30',location:'Example',note:'',status:'active',collecting:true})
describe('P4 templates and communication',()=>{
  it.each(['tr','en'] as const)('provides 12 immutable templates per channel in %s',language=>{
    for(const channel of ['whatsapp','email'] as const){const all=builtins(language,channel);expect(all).toHaveLength(12);expect(new Set(all.map(x=>x.id)).size).toBe(12);expect(all.every(x=>x.body&&x.subject)).toBe(true)}
  })
  it('projects only visible personal fields and reports missing variables, treating HTML as plain text',()=>{
    const c=contact(),p=newPersonal();p.contact.firstName='Public';p.contact.lastName='Name';p.contact.phoneNumbers=[{number:'+12025550142',kind:'work'},{number:'+442079460958',kind:'mobile'}];p.phones=[false,true]
    p.contact.emailAddresses=['private@example.test'];p.emails=[false]
    const values=valuesFor(c,p,'Example Fair','2026-11-30')
    const result=renderTemplate('<script>literal</script> {{tam_ad}} {{benim_adim}} {{benim_telefonum}} {{benim_epostam}} {{unknown}}',values)
    expect(result.text).toContain('Çağrı Örnek Public Name +442079460958')
    expect(result.text).toContain('<script>literal</script>')
    expect(result.text).not.toContain('private@example.test');expect(result.text).not.toContain('+12025550142')
    expect(result.missing).toEqual(['benim_epostam','unknown'])
  })
  it('validates and encodes user-triggered URLs',()=>{
    const c=contact(),body='Çağrı & teklif?\nMerhaba'
    const wa=whatsappLink(c,'+12025550142',body)!
    expect(new URL(wa).searchParams.get('text')).toBe(body)
    expect(whatsappLink(c,'not a phone',body)).toBeUndefined()
    expect(whatsappLink({...c,importSource:'vcf'},'05320000000',body)).toBeUndefined()
    const mail=emailLink('sample@example.test','Konu & bilgi',body)!
    expect(new URL(mail).searchParams.get('subject')).toBe('Konu & bilgi')
    expect(new URL(mail).searchParams.get('body')).toBe(body)
    expect(emailLink('bad\r\n@example.test','x',body)).toBeUndefined()
    expect(emailLink('sample@example.test','x\r\nBcc: test',body)).toBeUndefined()
  })
})
describe('P4 dates and independent ICS parsing',()=>{
  it('groups date-only and timed records at local midnight, and preserves terminal states',()=>{
    const c=contact(),now=new Date(2026,10,30,12,1)
    expect(followGroup(follow(c.id),now)).toBe('today')
    expect(followGroup(follow(c.id,{time:'12:00'}),now)).toBe('late')
    expect(followGroup(follow(c.id,{time:'12:02'}),now)).toBe('today')
    expect(followGroup(follow(c.id,{date:'2026-11-29'}),now)).toBe('late')
    expect(followGroup(follow(c.id,{date:'2026-12-01'}),now)).toBe('upcoming')
    expect(followGroup(follow(c.id,{status:'done'}),now)).toBe('done')
    expect(followGroup(follow(c.id),new Date(2026,11,1,0,0))).toBe('late')
    expect(dateOffset(1,new Date(2026,11,31,23,59))).toBe('2027-01-01')
    expect(monthOffset(new Date(2026,0,31))).toBe('2026-02-28')
  })
  it('parses all-day and timed ICS, CRLF, UTF-8 folding and escaped values',()=>{
    const f=follow(contact().id,{title:'Çağrı '.repeat(22)})
    const raw=calendarContent(f,'Örnek',new Date('2026-11-30T12:00:00Z'))
    expect(raw.endsWith('\r\n')).toBe(true)
    expect(raw.split('\r\n').every(line=>new TextEncoder().encode(line).length<=75)).toBe(true)
    const comp=new ICAL.Component(ICAL.parse(raw)).getFirstSubcomponent('vevent')!
    const e=new ICAL.Event(comp)
    expect(e.uid).toBe(f.id+'@claudevizit.local');expect(e.startDate.isDate).toBe(true)
    expect(e.startDate.toString()).toBe('2026-11-30');expect(e.endDate.toString()).toBe('2026-12-01')
    expect(e.summary).toBe(f.title+' — Örnek');expect(e.description).toBe(f.note)
    const timed=new ICAL.Event(new ICAL.Component(ICAL.parse(calendarContent({...f,time:'13:00'},'Örnek'))).getFirstSubcomponent('vevent')!)
    expect(timed.startDate.toJSDate().toISOString()).toBe(localInstant(f.date,'13:00').toISOString())
    expect(timed.endDate.toJSDate().getTime()-timed.startDate.toJSDate().getTime()).toBe(1800000)
  })
  it('uses local civil dates across DST transitions (when timezone supports DST)',()=>{
    const previous=process.env.TZ
    try{process.env.TZ='America/New_York';const d=new Date(2026,2,7,12);expect(dateOffset(1,d)).toBe('2026-03-08');expect(localDate(new Date(2026,10,1,0,30))).toBe('2026-11-01');expect(localInstant('2026-03-08','12:00').getHours()).toBe(12)}
    finally{if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous}
  })
})
describe('P4 store and backup',()=>{
  it('saves events, relationships and multiple follows, moves links atomically and cascades on deletion',async()=>{
    await networking.clear();await cards.clear()
    const a=contact(),b=contact();await cards.bulkAdd([a,b])
    const e=await saveNetwork(event());const e2=await saveNetwork(event())
    expect((await networking.get(e.id))?.kind==='event'&&(await networking.get(e.id) as EventRecord).collecting).toBe(false)
    await linkContact(a.id,e.id);await linkContact(a.id,e.id);await linkContact(b.id,e.id)
    const f=follow(a.id,{eventId:e.id});await saveNetwork(f);await saveNetwork(follow(a.id))
    const h:Interaction={...newMeta(),kind:'interaction',cardId:a.id,channel:'meeting',at:new Date().toISOString(),note:'Manual'}
    await saveNetwork(h)
    await db.transaction('rw',cards,networking,async()=>{await moveContactLinks(a.id,b.id);await cards.delete(a.id)})
    expect(await networking.where('cardId').equals(a.id).count()).toBe(0)
    expect(await networking.where('cardId').equals(b.id).count()).toBe(4)
    expect((await networking.get(f.id) as Follow).cardId).toBe(b.id)
    await deleteContacts([b.id]);expect(await networking.where('cardId').equals(b.id).count()).toBe(0)
    expect(await networking.get(e2.id)).toBeDefined()
    await networking.clear();await cards.clear()
  })
  it('roundtrips networking with relationship validation and no overwrite',async()=>{
    await networking.clear();await cards.clear()
    const c=contact(),e=event(),f=follow(c.id,{eventId:e.id})
    const template:Template={...newMeta(),kind:'template',name:'Custom',category:'Sample',channel:'email',language:'tr',subject:'Konu',body:'{{tam_ad}}',favorite:true}
    const invalid=follow(crypto.randomUUID(),{eventId:e.id})
    const list=[e,f,template,invalid]
    const full=await readFullRestoreFile(backupFile([c],new Date(),[],list))
    expect(full.network).toEqual(list)
    expect((await restoreFull(full.records,full.personal,full.network)).networkAdded).toBe(3)
    expect(await networking.get(invalid.id)).toBeUndefined()
    expect((await restoreFull([c],[],[{...f,title:'Overwrite'}])).networkSkipped).toBe(1)
    expect((await networking.get(f.id) as Follow).title).toBe(f.title)
    expect((await readFullRestoreFile(backupFile([c]))).network).toEqual([])
    const before=await fingerprint([c],[],[f]),after=await fingerprint([c],[],[{...f,status:'done'}])
    expect(backupChanges(after,{date:new Date().toISOString(),fingerprints:before}).edited).toBe(1)
    await networking.clear();await cards.clear()
  })
  it('rejects missing contacts and system template modification',async()=>{
    await expect(saveNetwork(follow(crypto.randomUUID()))).rejects.toThrow('missing contact')
    await expect(saveNetwork(builtins('tr','email')[0])).rejects.toThrow('Built-in')
  })
})

it('migrates v3 data, including personal cards, to v4 without changes',async()=>{
  const {default:Dexie}=await import('dexie')
  const {personalCards}=await import('../src/services/my-card-store')
  const {backupMeta}=await import('../src/services/backup')
  db.close();await Dexie.delete('kartvizit')
  const old=new Dexie('kartvizit')
  old.version(1).stores({cards:'id, createdAt, company, isFavorite, *tags'})
  old.version(2).stores({backupMeta:'id'})
  old.version(3).stores({personalCards:'id'})
  const c=contact(),p={...newPersonal(),label:'Legacy profile',contact:{...newPersonal().contact,fullName:'Legacy'}}
  await old.table('cards').put(c);await old.table('personalCards').put(p);await old.table('backupMeta').put({id:'snapshot',snapshot:{date:'2026-11-30T12:00:00.000Z',fingerprints:{[c.id]:'old'}}})
  old.close();await db.open()
  expect(await cards.get(c.id)).toEqual(c)
  expect(await personalCards.get(p.id)).toEqual(p)
  expect((await backupMeta.get('snapshot'))?.snapshot?.fingerprints[c.id]).toBe('old')
  expect(await networking.count()).toBe(0)
  await cards.clear();await personalCards.clear();await backupMeta.clear()
})
