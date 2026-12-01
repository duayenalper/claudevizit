import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import QRCode from 'qrcode'
import {PNG} from 'pngjs'
import {parseQr,textDrafts,textLimit} from '../src/services/smart-capture'
import {decodePixels} from '../src/services/qr-decoder'
import {backup,readBackup} from '../src/services/file-contract'
import {portableCard} from '../src/services/transfer-contract'
import {insights} from '../src/services/insights'
import {applicationPayload,encodePayload,decodePayload} from '../src/services/vault-format'
import {seal,unseal} from '../src/services/vault-crypto'
const vcard=(version:string)=>'BEGIN:VCARD\r\nVERSION:'+version+'\r\nFN:Çağrı Işık\r\nTEL:+905551234567\r\nEMAIL:test@example.test\r\nEMAIL:other@example.test\r\nEND:VCARD\r\n'
describe('P8 content',()=>{
 it.each(['2.1','3.0','4.0'])('vCard %s',version=>{const r=parseQr(vcard(version));expect(r.kind).toBe('vcard');expect(r.drafts[0].card).toMatchObject({fullName:'Çağrı Işık',importSource:'qr',sourceType:'manual',emailAddresses:['test@example.test','other@example.test'],rawOcrText:'',ocrConfidence:null})})
 it('MECARD, telephone, email and link',()=>{expect(parseQr('MECARD:N:Işık,Çağrı;TEL:+905551234567;EMAIL:a@example.test;ORG:Example;NOTE:Hello;;').drafts[0].card.fullName).toBe('Çağrı Işık');expect(parseQr('tel:+905551234567').kind).toBe('phone');expect(parseQr('mailto:a@example.test?subject=hello').kind).toBe('email');expect(parseQr('https://example.test').kind).toBe('url')})
 it.each(['WIFI:S:test;P:abc;;','otpauth://totp/test','javascript:alert(1)','bitcoin:123','https://name:password@example.test','random prose without contact'])('rejects %s',value=>expect(parseQr(value).kind).toBe('unsupported'))
 it('labeled Turkish signature with extension, no raw text',()=>{const r=textDrafts('Ad Soyad: Çağrı Işık\nŞirket: Örnek Teknoloji\nUnvan: Mühendis\nT: +90 555 123 45 67\nE: test@example.test\nW: https://example.test');expect(r[0].card).toMatchObject({fullName:'Çağrı Işık',company:'Örnek Teknoloji',jobTitle:'Mühendis',emailAddresses:['test@example.test'],websites:['https://example.test'],importSource:'text',rawOcrText:'',fieldConfidence:{}});expect(r[0].card.phoneNumbers[0].number).toBe('+905551234567')})
 it('splits people and avoids inferred email names',()=>{const r=textDrafts('Name: Example Person\na@example.test\n\nName: Other Person\nb@example.test');expect(r.map(d=>d.card.emailAddresses)).toEqual([['a@example.test'],['b@example.test']]);expect(textDrafts('a@example.test')[0].card.fullName).toBe('');expect(textDrafts('ordinary prose')).toEqual([]);expect(()=>textDrafts('a'.repeat(textLimit+1))).toThrow('size')})
 it('keeps source through JSON and encrypted vault, strips unsupported Artifact source',async()=>{const data=[parseQr(vcard('3.0')).drafts[0].card,textDrafts('a@example.test')[0].card];expect(readBackup(backup(data))).toEqual(data);expect(insights(data,[]).sources).toMatchObject({qr:1,text:1,scan:0});expect(portableCard(data[0]).importSource).toBeUndefined();const result=decodePayload(await unseal(await seal(encodePayload(applicationPayload({data,personal:[],network:[],tools:[]},'full')),'Synthetic long password'),'Synthetic long password'));expect(result.kind==='application'&&result.records).toEqual(data)})
})
describe('synthetic benchmark',()=>{
 const samples=[['simple',vcard('3.0'),180],['dense',vcard('4.0').replace('END:VCARD','NOTE:'+'Synthetic note '.repeat(40)+'\r\nEND:VCARD'),600],['mecard','MECARD:N:Example,Test;EMAIL:a@example.test;;',160],['small','tel:+905551234567',90]] as const
 it.each(samples)('QR %s exact decode',async(name,value,width)=>{const png=PNG.sync.read(await QRCode.toBuffer(value,{width,errorCorrectionLevel:'M'}));const start=performance.now();const actual=decodePixels(new Uint8ClampedArray(png.data),png.width,png.height);process.stdout.write('P8 QR '+name+' '+Math.round(performance.now()-start)+' ms\n');expect(actual).toBe(value)})
 it('negative QR image',()=>expect(decodePixels(new Uint8ClampedArray(100*100*4).fill(255),100,100)).toBeUndefined())
 it.each(['Name: Example Person\nCompany: Example\nTitle: Engineer\nEmail: a@example.test','Ad Soyad: Çağrı Işık\nŞirket: Örnek\nE: a@example.test','WhatsApp\n+905551234567','a@example.test\nb@example.test','Name: Example\na@example.test\n\nName: Other\nb@example.test','No contact here'])('text benchmark %s',value=>{const start=performance.now(),result=textDrafts(value);process.stdout.write('P8 text '+result.length+' '+Math.round((performance.now()-start)*100)/100+' ms\n');expect(result.length).toBe(value==='No contact here'?0:value.includes('\n\n')?2:1)})
})

it('P8 rotated QR and card canvas decode exact content',async()=>{
 const source=vcard('3.0'),p=PNG.sync.read(await QRCode.toBuffer(source,{width:280}))
 const rotated=new Uint8ClampedArray(p.data.length)
 for(let y=0;y<p.height;y++)for(let x=0;x<p.width;x++){const from=(y*p.width+x)*4,to=(x*p.height+p.height-1-y)*4;rotated.set(p.data.subarray(from,from+4),to)}
 const start=performance.now();expect(decodePixels(rotated,p.height,p.width)).toBe(source)
 process.stdout.write('P8 QR rotated '+Math.round(performance.now()-start)+' ms\n')
 const width=900,height=550,card=new Uint8ClampedArray(width*height*4).fill(255)
 for(let y=0;y<p.height;y++)card.set(p.data.subarray(y*p.width*4,(y+1)*p.width*4),((y+100)*width+570)*4)
 const cardStart=performance.now();expect(decodePixels(card,width,height)).toBe(source)
 process.stdout.write('P8 QR card '+Math.round(performance.now()-cardStart)+' ms\n')
})
it('P8 text expected fields and uncertainty',()=>{
 const cases=[
  {input:'Çağrı Işık\nSoftware Engineer\nExample Technology\nM: +905551234567\nE: a@example.test\nW: https://example.test',expected:{fullName:'Çağrı Işık',jobTitle:'Software Engineer',company:'Example Technology',emailAddresses:['a@example.test'],websites:['https://example.test']}},
  {input:'Name: Example Person\nOffice: +12025550142 ext 123\nFax: +12025550143\nE: a@example.test\nE: b@example.test',expected:{fullName:'Example Person',emailAddresses:['a@example.test','b@example.test']}},
  {input:'a@example.test',expected:{fullName:'',company:'',jobTitle:'',emailAddresses:['a@example.test']}},
  {input:'Name: Example Person\nCompany: Example Corporation\nE: a@example.test\nThis email is confidential.',expected:{fullName:'Example Person',company:'Example Corporation',emailAddresses:['a@example.test'],notes:''}}
 ]
 for(const {input,expected} of cases){const start=performance.now(),card=textDrafts(input)[0].card;expect(card).toMatchObject(expected);expect(card.needsReview).toBe(true);process.stdout.write('P8 expected fields '+Object.keys(expected).length+' '+Math.round((performance.now()-start)*100)/100+' ms\n')}
 expect(textDrafts(cases[1].input)[0].card.phoneNumbers.map(p=>p.number)).toEqual(['+12025550142 ext 123','+12025550143'])
})
