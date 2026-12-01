import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import { cards, combine, duplicates, fold, matches, newCard, normalizePhone, safeUrl } from '../src/services/cards'
import { backup, csv, formulaSafe, makeFile, readBackup, readRestoreFile, restore, vcard } from '../src/services/export'
import { claudeExport, parseClaudeTransfer, importClaudeTransfer, inspectTransfer, transferState } from '../src/services/claude-transfer'
import { createArchive, extractionDrafts } from '../artifact/src/providers'
import { BusinessCardParser } from '../src/services/parser'

const parse=(text:string)=>new BusinessCardParser().parse({text,confidence:96,lines:[]})
describe('Kartvizit ayrıştırma ve arama',()=>{
  it('Türkçe karakterleri normalize eder',()=>{
    expect(fold('Şahin ÇAĞRI Işık Öztürk İpek Ünal')).toBe('sahin cagri isik ozturk ipek unal')
  })
  it('Türkiye ve uluslararası telefonları sınıflandırıp normalize eder',()=>{
    expect(normalizePhone('0532 000 00 00')).toBe('+905320000000')
    expect(normalizePhone('0044 20 7946 0958')).toBe('+442079460958')
    expect(parse('GSM: 0532 000 00 00\nOffice: +1 (202) 555-0142\nFaks: +90 212 000 00 00').phoneNumbers).toEqual([
      {number:'+905320000000',kind:'mobile'},{number:'+12025550142',kind:'work'},{number:'+902120000000',kind:'fax'},
    ])
  })
  it('e-posta alan adını web sitesi olarak tekrarlamaz',()=>{
    const result=parse('hello@example.test\nhttps://example.com\nlinkedin.com/in/sample')
    expect(result.emailAddresses).toEqual(['hello@example.test'])
    expect(result.websites).toEqual(['https://example.com'])
    expect(result.socialLinks).toEqual(['linkedin.com/in/sample'])
  })
  it('Türkçe ve İngilizce alanları tespit eder ve tahminleri işaretler',()=>{
    const tur=parse('Örnek Şahin\nDeneme Teknoloji A.Ş.\nGenel Müdür\nDepartman: Ürün\nAdres: Deneme Mah. 12\nŞehir: İstanbul\nÜlke: Türkiye\nPosta kodu: 34000')
    expect(tur).toMatchObject({firstName:'Örnek',lastName:'Şahin',company:'Deneme Teknoloji A.Ş.',jobTitle:'Genel Müdür',department:'Ürün',needsReview:true})
    expect(tur.addresses[0]).toEqual({street:'Deneme Mah. 12',city:'İstanbul',country:'Türkiye',postalCode:'34000'})
    expect(parse('Sample Contact\nExample Studio\nFounder').jobTitle).toBe('Founder')
    expect(parse('office@example.test').fullName).toBe('')
  })
  it('mükerrer kayıtları üç kuralla bulur ve birleştirir',()=>{
    const original={...newCard(),fullName:'Örnek Şahin',company:'Örnek Şirket',emailAddresses:['hello@example.test'],phoneNumbers:[{number:'0532 000 00 00',kind:'mobile'} as const],notes:'Önceki not'}
    expect(duplicates({...newCard(),emailAddresses:['HELLO@example.test']},[original])).toEqual([original])
    expect(duplicates({...newCard(),phoneNumbers:[{kind:'work',number:'+90 532 0000000'}]},[original])).toEqual([original])
    expect(duplicates({...newCard(),fullName:'Ornek Sahi',company:'ornek sirket'},[original])).toEqual([original])
    expect(combine(original,{...newCard(),notes:'Yeni not'},true)).toMatchObject({id:original.id,notes:'Önceki not\nYeni not',emailAddresses:['hello@example.test']})
  })
  it('binlerce kartvizitte farklı alanları arar',()=>{
    const data=Array.from({length:5000},(_,i)=>({...newCard(),company:'Örnek Grup '+i,notes:'Ürün'}))
    data[4901].fullName='Çağrı Işık'
    expect(data.filter(c=>matches(c,'cagri isik urun 4901'))).toEqual([data[4901]])
  })
})
describe('Dosyalar ve kalıcılık',()=>{
  const record={...newCard(),fullName:'Örnek Şahin',company:'Çağrı',notes:'=SUM(1,2)'}
  it('BOM içeren CSV üretir ve formülleri etkisizleştirir',()=>{
    expect(csv([record])).toMatch(/^\uFEFF/)
    expect(csv([record])).toContain('"\'=SUM(1,2)"')
    expect(formulaSafe('  @evil')).toBe("'  @evil")
  })
  it('vCard metninde yeni satırları ve ayırıcıları kaçırır',()=>{
    const output=vcard([{...record,notes:'a,b\r\nTEL:123'}])
    expect(output).toContain('FN:Örnek Şahin\r\n')
    expect(output).toContain('NOTE:a\\,b\\nTEL:123')
  })
  it('gerçek XLSX dosyası üretir',async()=>{
    const file=await makeFile([record],'xlsx')
    expect(file.name).toMatch(/\.xlsx$/)
    expect([...new Uint8Array(await file.arrayBuffer()).slice(0,4)]).toEqual([80,75,3,4])
  })
  it('JSON verisini doğrular ve mevcut kayıtlar üzerine yazmaz',async()=>{
    expect(readBackup(backup([record]))).toEqual([record])
    expect(()=>readBackup(backup([record,record]))).toThrow()
    expect(()=>readBackup('{"format":"kartvizit","version":1,"cards":[{"id":"x"}]}')).toThrow()
    await cards.put(record)
    const added={...newCard(),fullName:'Yedek Kayıt'}
    const file=new File([backup([{...record,notes:'üzerine yazma'},added])],'backup.json')
    expect(await restore(await readRestoreFile(file))).toEqual({added:1,skipped:1})
    expect(await cards.get(record.id)).toEqual(record)
    expect(await cards.get(added.id)).toEqual(added)
    await cards.bulkDelete([record.id,added.id])
  })
  it('IndexedDB oluşturma, düzenleme, yıldızlama, yeniden açma ve silmeyi destekler',async()=>{
    await cards.add(record)
    await cards.update(record.id,{isFavorite:true,tags:['Test']})
    cards.db.close()
    await cards.db.open()
    expect(await cards.get(record.id)).toMatchObject({isFavorite:true,tags:['Test']})
    await cards.delete(record.id)
    expect(await cards.get(record.id)).toBeUndefined()
  })
  it('zararlı protokolleri ve kimlik içeren URL’leri reddeder',()=>{
    for(const value of ['javascript:alert(1)','data:text/html,n','file:///etc/passwd','https://a@b.example','//example.com']) expect(safeUrl(value)).toBeUndefined()
    expect(safeUrl('example.com')).toBe('https://example.com/')
  })
})


describe('Claude Artifact aktarımı',()=>{
  it('fotoğrafları ve ham OCR verisini çıkarır, kimliği korur',()=>{
    const card={...newCard('scan'),fullName:'Örnek Kişi',rawOcrText:'private OCR',ocrConfidence:92,photos:['data:image/jpeg;base64,YQ==']}
    const result=parseClaudeTransfer(claudeExport([card]))[0]
    expect(result).toMatchObject({id:card.id,fullName:card.fullName,rawOcrText:'',ocrConfidence:null,fieldConfidence:{}})
    expect(result.photos).toBeUndefined()
    expect(()=>parseClaudeTransfer('{"format":"kartvizit","version":1,"cards":[{}]}')).toThrow()
    expect(()=>parseClaudeTransfer(claudeExport([card,card]))).toThrow()
  })
  it('yalnızca yeni kayıtları ve yeni sürümleri alır, benzer kartları korur',async()=>{
    const original={...newCard(),fullName:'Örnek Kişi',emailAddresses:['claude-transfer@example.test'],rawOcrText:'local',createdAt:'2026-01-01T00:00:00.000Z',updatedAt:'2026-01-01T00:00:00.000Z'}
    try{
      expect(await importClaudeTransfer([original])).toMatchObject({added:1})
      await cards.update(original.id,{rawOcrText:'local OCR'})
      const newer={...original,company:'Yeni şirket',updatedAt:'2026-01-02T00:00:00.000Z'}
      expect(await importClaudeTransfer([newer])).toMatchObject({updated:1})
      expect(await cards.get(original.id)).toMatchObject({company:'Yeni şirket',rawOcrText:'local OCR'})
      expect(await importClaudeTransfer([newer])).toMatchObject({skipped:1})
      expect(await importClaudeTransfer([{...newer,company:'Çakışan'}])).toMatchObject({conflicts:1})
      expect(await importClaudeTransfer([{...newer,id:crypto.randomUUID()}])).toMatchObject({conflicts:1})
    }finally{await cards.delete(original.id)}
  })
})

describe('İncelenen aktarım ve Artifact sözleşmesi',()=>{
  it('geçersiz satırları sayar ve beklenmeyen özel alanları atar',()=>{
    const valid={...newCard(),fullName:'Örnek Işık',photos:['invalid local data'],rawOcrText:'secret'}
    const result=inspectTransfer(JSON.stringify({format:'kartvizit',version:1,cards:[valid,{},valid]}))
    expect(result.invalid).toBe(2)
    expect(result.cards).toHaveLength(1)
    expect(result.cards[0]).toMatchObject({fullName:'Örnek Işık',rawOcrText:''})
    expect(result.cards[0]).not.toHaveProperty('photos')
  })
  it('karar yokken yazmaz; mevcut yerel bilgiyi ve dolu alanı korur',async()=>{
    const original={...newCard('scan'),fullName:'Yerel Örnek',company:'Yerel firma',rawOcrText:'local OCR',photos:['data:image/jpeg;base64,YQ=='],updatedAt:'2026-01-01T00:00:00.000Z'}
    const incoming={...original,company:'',jobTitle:'Yeni unvan',updatedAt:'2026-01-02T00:00:00.000Z'}
    await cards.put(original)
    try{
      await expect(importClaudeTransfer([incoming],new Map())).rejects.toThrow('stale')
      expect(await cards.get(original.id)).toMatchObject({jobTitle:''})
      const decision={choice:'incoming' as const,targetId:original.id,targetState:transferState(original)}
      expect(await importClaudeTransfer([incoming],new Map([[incoming.id,decision]]))).toMatchObject({updated:1,conflicts:1})
      expect(await cards.get(original.id)).toMatchObject({company:'Yerel firma',jobTitle:'Yeni unvan',photos:original.photos,rawOcrText:'local OCR'})
      expect(await importClaudeTransfer([incoming],new Map())).toMatchObject({duplicates:1,updated:0})
    }finally{await cards.delete(original.id)}
  })
  it('AI çıktısına güvenilen kimlik ve tarih ekler; kayıt yazma hatasında başarı bildirmez',async()=>{
    const [draft]=extractionDrafts(JSON.stringify({cards:[{id:'untrusted',fullName:'Claude Örnek',uncertain:['company'],photos:['x']}]}))
    expect(draft.card.id).not.toBe('untrusted')
    expect(draft.card).toMatchObject({fullName:'Claude Örnek',needsReview:true,sourceType:'scan'})
    expect(draft.card).not.toHaveProperty('photos')
    expect(()=>extractionDrafts('not-json')).toThrow()
    const session=createArchive()
    expect(await session.save([draft.card])).toHaveLength(1)
    expect(await createArchive().load()).toHaveLength(0)
    const personal=createArchive({readPrivate:async()=>null,writePrivate:async()=>{throw new Error('denied')}})
    await expect(personal.save([draft.card])).rejects.toThrow('denied')
    expect(await personal.load()).toEqual([])
  })
})

describe('P0 backup status and storage',()=>{
  it('detects additions, edits, deletions and photo changes by content',async()=>{
    const {fingerprint,backupChanges,backupFile,shouldRemind,reminderDefaults}=await import('../src/services/backup')
    const a=newCard(),b=newCard(),c=newCard()
    const snapshot={date:new Date().toISOString(),fingerprints:await fingerprint([a,b])}
    const next=await fingerprint([{...a,photos:['data:image/jpeg;base64,AAAA']},c])
    expect(backupChanges(next,snapshot)).toEqual({added:1,edited:1,deleted:1,changed:true})
    expect(backupChanges(await fingerprint([a,b]),snapshot).changed).toBe(false)
    expect(shouldRemind(next,undefined,reminderDefaults)).toBe(true)
    expect(shouldRemind(next,snapshot,reminderDefaults)).toBe(false)
    expect(shouldRemind({...snapshot.fingerprints,...Object.fromEntries(Array.from({length:10},(_,i)=>['new'+i,'hash']))},snapshot,reminderDefaults)).toBe(true)
    expect(shouldRemind({}, {date:snapshot.date,fingerprints:Object.fromEntries(Array.from({length:5},(_,i)=>['old'+i,'hash']))},reminderDefaults)).toBe(true)
    expect(shouldRemind(next,snapshot,reminderDefaults,Date.now()+31*86400000)).toBe(true)
    expect(shouldRemind(next,undefined,{enabled:false,snoozedUntil:0})).toBe(false)
    expect(shouldRemind(next,undefined,{enabled:true,snoozedUntil:Date.now()+10000})).toBe(false)
    const file=backupFile([a,b],new Date(2026,10,30,15,30))
    expect(file.name).toBe('claudevizit-yedek-2026-11-30-1530.json')
    expect(readBackup(await file.text())).toEqual([a,b])
    expect(readBackup(await backupFile([]).text())).toEqual([])
  })
  it('supports unavailable and denied storage APIs',async()=>{
    const {storageStatus,requestPersistence}=await import('../src/services/storage')
    const unavailable={} as StorageManager
    expect(await storageStatus(unavailable)).toEqual({usage:undefined,quota:undefined,persisted:undefined,supported:false})
    expect(await requestPersistence(unavailable)).toBe(false)
    const denied={estimate:async()=>({usage:8,quota:10}),persisted:async()=>false,persist:async()=>false} as StorageManager
    expect(await storageStatus(denied)).toEqual({usage:8,quota:10,persisted:false,supported:true})
    expect(await requestPersistence(denied)).toBe(false)
  })
  it('keeps reminder preferences on reopening IndexedDB',async()=>{
    const {backupMeta,saveReminder}=await import('../src/services/backup')
    await saveReminder({enabled:false,snoozedUntil:0})
    cards.db.close()
    await cards.db.open()
    expect((await backupMeta.get('preferences'))?.preferences?.enabled).toBe(false)
    await backupMeta.clear()
  })
})

it('records only completed backup actions and falls back when file sharing is unavailable',async()=>{
  const {backupMeta,createBackup}=await import('../src/services/backup')
  const card=newCard()
  await backupMeta.clear()
  try{
    vi.stubGlobal('navigator',{canShare:()=>true,share:async()=>{throw new DOMException('Cancelled','AbortError')}})
    expect(await createBackup([card],true)).toBe('cancelled')
    expect(await backupMeta.get('snapshot')).toBeUndefined()
    vi.stubGlobal('navigator',{canShare:()=>true,share:async()=>{throw new Error('share failed')}})
    await expect(createBackup([card],true)).rejects.toThrow('share failed')
    expect(await backupMeta.get('snapshot')).toBeUndefined()
    vi.stubGlobal('navigator',{canShare:()=>false})
    const click=vi.fn()
    vi.stubGlobal('document',{createElement:()=>({click})})
    expect(await createBackup([card],true)).toBe('downloaded')
    expect(click).toHaveBeenCalledOnce()
    const snapshot=await backupMeta.get('snapshot')
    expect(Object.keys(snapshot!.snapshot!.fingerprints)).toEqual([card.id])
    vi.stubGlobal('document',{createElement:()=>({click:()=>{throw new Error('download failed')}})})
    await expect(createBackup([],false)).rejects.toThrow('download failed')
    expect(await backupMeta.get('snapshot')).toEqual(snapshot)
    vi.stubGlobal('navigator',{canShare:()=>true,share:async()=>{}})
    expect(await createBackup([],true)).toBe('shared')
    expect(Object.keys((await backupMeta.get('snapshot'))!.snapshot!.fingerprints)).toHaveLength(0)
  }finally{vi.unstubAllGlobals();await backupMeta.clear()}
})

describe('P1 local scan measurements',()=>{
  it('distinguishes cancellation and calculates duration and correction counts',async()=>{
    const {summarize,correctionCount,detectedCount}=await import('../src/services/scan-metrics')
    const card=newCard(),after={...card,fullName:'Example',company:'Example Studio'}
    expect(correctionCount(card,after)).toBe(2)
    expect(detectedCount(after)).toBe(2)
    const base={id:'a',engine:'tesseract' as const,startedAt:0,totalMs:100,result:'completed' as const}
    expect(summarize([base,{...base,id:'b',totalMs:300,confidence:90,corrections:2,review:true},{...base,result:'cancelled'},{...base,result:'failed'}])).toMatchObject({attempts:4,completed:2,failed:1,cancelled:1,rate:.5,mean:200,median:200,confidence:90,corrections:2,review:.5})
    expect(summarize([]).median).toBeUndefined()
  })
})

describe('P11 atomic reviewed transfer',()=>{
  it('rejects a stale preview and preserves trash without partial writes',async()=>{
    const a={...newCard(),fullName:'P11 active'},b={...newCard(),fullName:'P11 trash'},c={...newCard(),fullName:'P11 new'}
    const {db}=await import('../src/services/cards')
    try{
      await cards.put(a)
      const expected=await cards.toArray()
      await cards.update(a.id,{company:'Changed after preview'})
      await expect(importClaudeTransfer([c],new Map(),0,expected)).rejects.toThrow('stale')
      expect(await cards.get(c.id)).toBeUndefined()
      await db.table('archiveTools').put({id:'trash:'+b.id,kind:'trash',card:b,relations:[],deletedAt:new Date().toISOString()})
      await expect(importClaudeTransfer([b,c],new Map())).rejects.toThrow('trashed')
      expect(await cards.get(b.id)).toBeUndefined()
      expect(await cards.get(c.id)).toBeUndefined()
    }finally{await cards.bulkDelete([a.id,b.id,c.id]);await db.table('archiveTools').delete('trash:'+b.id)}
  })
})
