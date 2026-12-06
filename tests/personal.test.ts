import 'fake-indexeddb/auto'
import {describe,expect,it} from 'vitest'
import jsQR from 'jsqr'
import {newPersonal,personalSchema,publicContact,publicText,publicVcf,personalFilename,templates} from '../src/services/my-card-contract'
import {emailSignatureHtml} from '../src/services/my-card-render'
import {draftFromQuick} from '../src/features/QuickCardWidget'
import {offlinePillLabel} from '../src/features/OfflineStatusPill'
import {buildCommandItems,filterCommands} from '../src/services/command-catalog'
import {qrMatrix} from '../src/services/my-card-render'
import {personalCards,savePersonal,removePersonal,duplicatePersonal} from '../src/services/my-card-store'
import {backupFile,fingerprint,backupChanges} from '../src/services/backup'
import {readFullRestoreFile,restoreFull,readBackup} from '../src/services/export'
import {cards,newCard} from '../src/services/cards'
import {parseVcf} from '../src/services/contact-bridge'
const sample=()=>{
  const p=newPersonal()
  p.label='Work'
  p.contact={...p.contact,firstName:'Çağrı',lastName:'Örnek',fullName:'Çağrı Örnek',company:'Sample',jobTitle:'Founder',phoneNumbers:[{number:'+12025550142',kind:'work'},{number:'+442079460958',kind:'mobile'}],emailAddresses:['public@example.test','private@example.test'],notes:'Bio'}
  p.phones=[true,false];p.emails=[true,false]
  return p
}
describe('P21 S5 quick card draft handoff',()=>{
  it('builds a schema-valid PersonalCard from the live widget fields',()=>{
    const draft=draftFromQuick({name:'Deniz Örnek',role:'Tasarımcı · Example Studio',contact:'deniz@example.test',accent:'#4340b4'})
    expect(personalSchema.safeParse(draft).success).toBe(true)
    expect(draft.contact.fullName).toBe('Deniz Örnek')
    expect(draft.contact.jobTitle).toBe('Tasarımcı')
    expect(draft.contact.company).toBe('Example Studio')
    expect(draft.contact.emailAddresses).toEqual(['deniz@example.test'])
    expect(draft.accent).toBe('#4340b4')
  })
})
describe('P21 S6 offline status pill',()=>{
  const t=(tr:string,en:string)=>tr||en
  it('uses ready language that does not read as a network error',()=>{
    expect(offlinePillLabel(true,t)).toBe('Çevrimdışı Hazır • Cihazda')
    expect(offlinePillLabel(false,t)).toBe('Cihazda hazır değil')
    expect(offlinePillLabel('12%',t)).toBe('Kaynaklar indiriliyor')
  })
})
describe('P21 S8 command palette catalog',()=>{
  it('filters allowlisted tools without storing file content',()=>{
    const items=buildCommandItems()
    expect(items.some(i=>i.id==='target')).toBe(true)
    expect(filterCommands(items,'500 kb').map(i=>i.id)).toContain('target')
    expect(filterCommands(items,'filigran').map(i=>i.id)).toContain('watermark')
    expect(filterCommands(items,'xyz-not-a-tool')).toEqual([])
  })
})
describe('P21 S9 local signature export',()=>{
  it('builds HTML signature from public projection only',()=>{
    const p=newPersonal()
    p.contact={...p.contact,fullName:'Public Name',emailAddresses:['public@example.test','hidden@example.test']}
    p.emails=[true,false]
    const html=emailSignatureHtml(p)
    expect(html).toContain('Public Name')
    expect(html).toContain('public@example.test')
    expect(html).not.toContain('hidden@example.test')
    expect(html).toContain('Local signature')
  })
})
describe('P3 public projection and QR',()=>{
  it('uses one projection for all text and vCard, excludes hidden data and identifiers',()=>{
    const p=sample()
    const projected=publicContact(p)
    expect(projected.phoneNumbers).toHaveLength(1);expect(projected.emailAddresses).toEqual(['public@example.test'])
    for(const output of [publicText(p),publicVcf(p)]){
      expect(output).toContain('Çağrı Örnek');expect(output).toContain('+12025550142')
      expect(output).not.toContain('private@example.test');expect(output).not.toContain('+442079460958');expect(output).not.toContain(p.id)
    }
    expect(parseVcf(publicVcf(p)).contacts[0].card.fullName).toBe('Çağrı Örnek')
    p.visible=p.visible.filter(k=>k!=='lastName')
    expect(publicText(p)).not.toContain('Örnek');expect(publicVcf(p)).not.toContain('Örnek');expect(personalFilename(p,'.png')).not.toContain('ornek')
  })
  it.each(templates)('independently decodes QR for template %s',async template=>{
    const p={...sample(),template}
    const matrix=await qrMatrix(p),scale=5,size=(matrix.size+8)*scale
    const pixels=new Uint8ClampedArray(size*size*4).fill(255)
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const row=Math.floor(y/scale)-4,col=Math.floor(x/scale)-4
      if(row>=0&&row<matrix.size&&col>=0&&col<matrix.size&&matrix.get(row,col)){const i=(y*size+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0}
    }
    const result=jsQR(pixels,size,size)
    expect(result?.data).toBe(publicVcf(p))
    expect(result?.data).not.toContain('private@example.test')
  })
  it('rejects oversized QR instead of silently shortening',async()=>{
    const p=sample();p.contact.notes='Çağrı'.repeat(120);p.contact.socialLinks=Array.from({length:8},()=> 'https://example.test/'+ 'x'.repeat(250))
    await expect(qrMatrix(p)).rejects.toThrow('qr-capacity')
    expect(publicVcf(p)).toContain('https://example.test/')
  })
})
describe('P3 independent local model and full backup',()=>{
  it('supports default, duplicate, delete and separate archive',async()=>{
    await personalCards.clear();await cards.clear()
    const a=await savePersonal(sample());expect(a.isDefault).toBe(true)
    const b=await savePersonal(duplicatePersonal(a));expect(b.isDefault).toBe(false)
    await savePersonal({...b,isDefault:true})
    expect((await personalCards.toArray()).filter(p=>p.isDefault).map(p=>p.id)).toEqual([b.id])
    await removePersonal(b.id)
    expect((await personalCards.get(a.id))?.isDefault).toBe(true)
    expect(await cards.count()).toBe(0)
    await personalCards.clear()
  })
  it('backs up all fields, detects personal changes, restores without overwrite and reads legacy backups',async()=>{
    await personalCards.clear();await cards.clear()
    const p=sample();p.profileImage='data:image/png;base64,AAAA';p.companyLogo='data:image/png;base64,BBBB';p.template='dark';p.isDefault=true
    const c=newCard()
    const file=backupFile([c],new Date(),[p])
    const full=await readFullRestoreFile(file)
    expect(full.personal).toEqual([p]);expect(readBackup(await file.text())).toEqual([c])
    const first=await fingerprint([c],[p])
    expect(backupChanges(await fingerprint([c],[{...p,accent:'#111111'}]),{date:new Date().toISOString(),fingerprints:first}).edited).toBe(1)
    expect(await restoreFull(full.records,full.personal)).toEqual({added:1,skipped:0,personalAdded:1,personalSkipped:0})
    expect(await restoreFull([c],[{...p,label:'changed'}])).toEqual({added:0,skipped:1,personalAdded:0,personalSkipped:1})
    expect((await personalCards.get(p.id))?.label).toBe(p.label)
    expect((await readFullRestoreFile(backupFile([c]))).personal).toEqual([])
    await personalCards.clear();await cards.clear()
  })
})

it('migrates an existing v2 archive and backup metadata without loss',async()=>{
  const {default:Dexie}=await import('dexie')
  const {db}=await import('../src/services/cards')
  const {backupMeta}=await import('../src/services/backup')
  db.close();await Dexie.delete('kartvizit')
  const old=new Dexie('kartvizit')
  old.version(1).stores({cards:'id, createdAt, company, isFavorite, *tags'})
  old.version(2).stores({backupMeta:'id'})
  const c={...newCard(),fullName:'Legacy contact'}
  await old.table('cards').put(c)
  await old.table('backupMeta').put({id:'snapshot',snapshot:{date:'2026-11-30T12:00:00.000Z',fingerprints:{[c.id]:'legacy'}}})
  old.close()
  await db.open()
  expect(await cards.get(c.id)).toEqual(c)
  expect((await backupMeta.get('snapshot'))?.snapshot?.fingerprints[c.id]).toBe('legacy')
  expect(await personalCards.count()).toBe(0)
  await cards.clear();await backupMeta.clear()
})
