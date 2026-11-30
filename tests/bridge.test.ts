import 'fake-indexeddb/auto'
import {appendFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {bridgeFile,candidateIndex,mapRows,mergeContact,parseCsv,parseVcf,proposeMapping} from '../src/services/contact-bridge'
import {readBridgeFile,checkBridgeFile} from '../src/services/bridge-reader'
import {importBridge} from '../src/services/bridge-archive'
import {cards,newCard} from '../src/services/cards'
import {makeFile} from '../src/services/export'
const vcf=(body:string,version='3.0')=>['BEGIN:VCARD','VERSION:'+version,...body.split('\n'),'END:VCARD',''].join('\r\n')
describe('P2 vCard',()=>{
  it.each(['2.1','3.0','4.0'])('reads version %s and multiple values',version=>{
    const parsed=parseVcf('\uFEFF'+vcf('FN:Çağrı Şahin\nN:Şahin;Çağrı;;;\nORG:Örnek;Ürün\nTITLE:Founder\nTEL;TYPE=CELL:+12025550142\nTEL;TYPE=HOME:02079460958\nEMAIL:a@example.test\nEMAIL:b@example.test\nADR;TYPE=HOME:;;Main\\; Street;City;Region;123;Country\nNOTE:Line 1\\nLine 2\nCATEGORIES:One,Two\nBDAY:20000101\nUID:external\nPHOTO;ENCODING=b:AAAA',version))
    expect(parsed.invalid).toBe(0)
    expect(parsed.contacts[0].card).toMatchObject({fullName:'Çağrı Şahin',phoneNumbers:[{number:'+12025550142',kind:'mobile'},{number:'02079460958',kind:'other'}],emailAddresses:['a@example.test','b@example.test'],notes:'Line 1\nLine 2',tags:['One','Two'],importSource:'vcf'})
    expect(parsed.contacts[0].warnings).toEqual(expect.arrayContaining(['BDAY','PHOTO','phone-label','UID']))
    expect(parsed.contacts[0].card.addresses[0].street).toBe('Main; Street')
  })
  it('retains folded original Apple/Android fields and QP values',async()=>{
    const original=vcf('FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=C3=87a=C4=9Fr=C4=B1=\n =20=C5=9Eahin\nitem1.TEL;TYPE=VOICE:05320000000\nitem1.X-ABLabel:Custom\nNOTE:long\n folded\nNICKNAME:Example','2.1')+vcf('FN:Example\nTEL;VALUE=uri:tel:+442079460958\nIMPP:sip:example@example.test','4.0')
    const parsed=parseVcf(original)
    expect(parsed.contacts.map(c=>c.card.fullName)).toEqual(['Çağrı Şahin','Example'])
    expect(parsed.contacts[0].card.notes).toBe('longfolded')
    const output=await bridgeFile(parsed.contacts,'vcf')
    expect(await output.text()).toBe(original)
    expect(parseVcf(await output.text()).contacts[1].card.phoneNumbers[0].number).toBe('+442079460958')
  })
  it('reports invalid records and rejects missing envelope',()=>{
    expect(parseVcf(vcf('FN:Example')+vcf('NOTE:missing')+'BEGIN:VCARD\nVERSION:3.0').invalid).toBe(2)
    expect(()=>parseVcf('not vcard')).toThrow()
  })
  it.each([1,100,1000,5000,10000])('parses and indexes %i synthetic people',n=>{
    const start=performance.now()
    const input=Array.from({length:n},(_,i)=>vcf('FN:Sample '+i+'\nEMAIL:sample'+i+'@example.test')).join('')
    const result=parseVcf(input)
    const index=candidateIndex(result.contacts)
    expect(result.contacts.length).toBe(n)
    expect(index(result.contacts[n-1])).toHaveLength(0)
    const resultRow={count:n,ms:Math.round(performance.now()-start),bytes:new TextEncoder().encode(input).length}
    if(process.env.BRIDGE_BENCHMARK_OUTPUT)appendFileSync(process.env.BRIDGE_BENCHMARK_OUTPUT,JSON.stringify(resultRow)+'\n')
    console.log('P2 benchmark',JSON.stringify(resultRow))
  })
})
describe('P2 CSV/XLSX',()=>{
  it.each([',',';','\t'])('handles delimiter %s, quotes and multiline',sep=>{
    const rows=parseCsv('\uFEFFAd Soyad'+sep+'Telefon'+sep+'Notlar\r\n"Örnek Şahin"'+sep+'05320000000'+sep+'"note ""quoted""\nsecond"\r\n')
    const result=mapRows(rows,proposeMapping(rows[0]),true,'csv')
    expect(result.contacts[0].card).toMatchObject({fullName:'Örnek Şahin',phoneNumbers:[{number:'05320000000',kind:'other'}],notes:'note "quoted"\nsecond'})
  })
  it('maps manual headerless columns and rejects malformed CSV',()=>{
    const rows=parseCsv('Sample,001234567,abc@example.test,def@example.test')
    expect(mapRows(rows,['fullName','phone','email','email'],false,'csv').contacts[0].card.emailAddresses).toHaveLength(2)
    expect(()=>parseCsv('"unterminated')).toThrow()
    expect(proposeMapping(['First Name','Family Name','Work Phone','Email Address','unknown'])).toEqual(['firstName','lastName','workPhone','email','ignore'])
  })
  it('reads actual XLSX output without losing text phone zeroes',async()=>{
    const card={...newCard(),fullName:'Example',phoneNumbers:[{kind:'mobile' as const,number:'05320000000'}]}
    const file=await makeFile([card],'xlsx')
    const parsed=await readBridgeFile(file)
    expect(parsed.format).toBe('xlsx')
    if(parsed.format!=='xlsx')throw new Error('format')
    const rows=parsed.sheets[0].rows
    const result=mapRows(rows,proposeMapping(rows[0]),true,'xlsx')
    expect(result.contacts[0].card.phoneNumbers[0].number).toBe('05320000000')
    await expect(readBridgeFile(new File(['bad'],'bad.xlsx'))).rejects.toThrow()
    expect(()=>checkBridgeFile(new File(['x'],'bad.xls'))).toThrow()
  })
})
describe('P2 duplicate and archive decisions',()=>{
  it('uses explicit candidates and does not infer country code',()=>{
    const a=parseVcf(vcf('FN:Sample\nTEL:05320000000\nEMAIL:a@example.test')).contacts[0]
    const b=parseVcf(vcf('FN:Different\nTEL:+905320000000')).contacts[0]
    const c=parseVcf(vcf('FN:Sample\nEMAIL:c@example.test')).contacts[0]
    expect(candidateIndex([a])(b)).toEqual([])
    expect(candidateIndex([a])(c)).toEqual([a])
    expect(mergeContact(a,c).card.emailAddresses).toEqual(['a@example.test','c@example.test'])
  })
  it('keeps existing unless explicitly chosen, writes atomically',async()=>{
    await cards.clear()
    const old={...newCard(),fullName:'Sample',emailAddresses:['same@example.test']}
    await cards.add(old)
    const incoming=parseVcf(vcf('FN:Sample\nEMAIL:same@example.test\nTEL:+12025550142')).contacts[0]
    expect(await importBridge([incoming],{})).toEqual({added:0,updated:0,skipped:1})
    expect(await importBridge([incoming],{[incoming.card.id]:{choice:'merge',target:old}})).toEqual({added:0,updated:1,skipped:0})
    expect((await cards.get(old.id))?.phoneNumbers).toHaveLength(1)
    await expect(importBridge([incoming],{[incoming.card.id]:{choice:'replace',target:old}})).rejects.toThrow('archive-changed')
    expect(await cards.count()).toBe(1)
    await cards.clear()
  })
})

it('reads multiple workbook sheets and numeric cached values as data',async()=>{
  const {default:write}=await import('write-excel-file/browser')
  const blob=await write([{sheet:'First',data:[[{value:'Name',type:String}],[{value:'Example',type:String}]]},{sheet:'Second',data:[[{value:'Phone',type:String}],[{value:'001234567',type:String}]]}]).toBlob()
  const result=await readBridgeFile(new File([blob],'multi.xlsx'))
  expect(result.format).toBe('xlsx')
  if(result.format!=='xlsx')throw new Error('format')
  expect(result.sheets.map(s=>s.name)).toEqual(['First','Second'])
  expect(result.sheets[1].rows[1][0]).toBe('001234567')
})

it('keeps hostile-looking text inert and existing export formula protection',async()=>{
  const {safeUrl}=await import('../src/services/card-contract')
  const parsed=mapRows([['<img src=x>','=1+1','javascript:alert(1)']],['fullName','notes','website'],false,'csv')
  expect(parsed.contacts[0].card.fullName).toBe('<img src=x>')
  expect(safeUrl(parsed.contacts[0].card.websites[0])).toBeUndefined()
  expect(await (await bridgeFile(parsed.contacts,'csv')).text()).toContain("'=1+1")
})
