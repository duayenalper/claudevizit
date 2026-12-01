import {describe,it,expect} from 'vitest'
import {BusinessCardParser} from '../src/services/parser'
const parse=(text:string)=>new BusinessCardParser().parse({text,confidence:96,lines:[]})
describe('P12 independent OCR contact fixtures',()=>{
 it('suggests whitespace repair only on labelled email, flags review and retains source',()=>{
  const text='E-posta: melis @ example.test'
  const c=parse(text)
  expect(c.emailAddresses).toEqual(['melis@example.test'])
  expect(c.fieldConfidence.emailAddresses).toBeLessThan(80)
  expect(c.needsReview).toBe(true)
  expect(c.rawOcrText).toBe(text)
  expect(parse('melis @ example.test').emailAddresses).toEqual([])
 })
 it('preserves Unicode name and international phone with extension',()=>{
  const c=parse('İPEK GÜNEŞ\nOffice: +44 20 7946 0123 ext 42\nEmail: ipek@example.test')
  expect(c.fullName).toBe('İPEK GÜNEŞ')
  expect(c.phoneNumbers).toEqual([{number:'+442079460123 ext 42',kind:'work'}])
  expect(c.emailAddresses).toEqual(['ipek@example.test'])
 })
 it('does not infer an unlabelled impossible reference as a phone',()=>{
  expect(parse('Ref: 123456789012345').phoneNumbers).toEqual([])
 })
 it('rejects malformed email and does not guess character substitutions',()=>{
  const c=parse('Email: a..b@invalid.test\nE: a@host..test\nEmail: useratexample.test')
  expect(c.emailAddresses).toEqual([])
 })
})

it('measures bounded synthetic XLSX export and re-import',async()=>{
 const {newCard}=await import('../src/services/card-contract')
 const {makeFile}=await import('../src/services/export')
 const {readBridgeFile}=await import('../src/services/bridge-reader')
 const data=Array.from({length:1000},(_,i)=>({...newCard(),fullName:'Synthetic '+i,emailAddresses:['fixture'+i+'@example.test']}))
 const start=performance.now(),file=await makeFile(data,'xlsx'),exportMs=performance.now()-start
 const readStart=performance.now(),result=await readBridgeFile(file),importMs=performance.now()-readStart
 expect(result.format).toBe('xlsx')
 if(result.format!=='xlsx')throw new Error('format')
 expect(result.sheets[0].rows).toHaveLength(1001)
 process.stdout.write('P12 XLSX 1000 export ms '+Math.round(exportMs)+' import ms '+Math.round(importMs)+' bytes '+file.size+'\n')
})
