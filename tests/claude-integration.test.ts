import {describe,it,expect} from 'vitest'
import {extractionDrafts,extractionPrompt} from '../src/services/claude-extraction'
import {claudeCapabilities,artifactUrl} from '../src/services/claude-capabilities'
import {claudeExport,inspectTransfer,planTransfer} from '../src/services/transfer-contract'
import {newCard} from '../src/services/card-contract'
import {insights} from '../src/services/insights'
import {createArchive} from '../artifact/src/providers'

describe('P11 local contracts',()=>{
 it('does not infer host readiness from a URL or online status',()=>{
  expect(claudeCapabilities('https://claude.ai/artifact/demo',true)).toMatchObject({link:'configured',access:'unverified',vision:'unverified',personalStorage:'unverified',manualJson:true})
  expect(claudeCapabilities('',false)).toMatchObject({link:'missing',network:'offline',manualJson:true})
  expect(artifactUrl('https://claude.ai.example.test/artifact/demo')).toBeUndefined()
  expect(artifactUrl('https://claude.ai/artifact/demo?secret=x')).toBeUndefined()
 })
 it('reviews fenced responses, assigns IDs locally, and strips extra private fields',()=>{
  const draft=extractionDrafts('\x60\x60\x60json\n'+JSON.stringify({cards:[{fullName:'Işık Örnek',phoneNumbers:[{number:'+442079460123',kind:'work'}],emailAddresses:['a@example.test','b@example.test'],uncertain:['company'],notes:'private',id:'untrusted'}]})+'\n\x60\x60\x60')[0]
  expect(draft.card).toMatchObject({fullName:'Işık Örnek',company:'',notes:'',ocrConfidence:null,scanEngine:'claude',needsReview:true})
  expect(draft.card.phoneNumbers[0].number).toBe('+442079460123')
  expect(draft.uncertain).toEqual(['company'])
  expect(insights([draft.card],[]).sources.claude).toBe(1)
  expect(insights([draft.card],[]).sources.scan).toBe(0)
  expect(extractionPrompt).toContain('Do not browse')
 })
 it.each(['not json','{"cards":[{}]}','{"cards":[{"fullName":7}]}','{"format":"kartvizit","version":2,"cards":[{"fullName":"X"}]}','x'.repeat(1024*1024+1)])('rejects unreadable, empty, wrong-version or oversized input',value=>expect(()=>extractionDrafts(value)).toThrow())
 it('keeps original v1 and opt-in notes separate',()=>{
  const c={...newCard(),fullName:'Example',notes:'private',tags:['private'],rawOcrText:'private',photos:['data:image/jpeg;base64,YQ==']}
  expect(inspectTransfer(claudeExport([c],{includeNotes:false})).cards[0]).toMatchObject({notes:'',tags:[],rawOcrText:''})
  expect(inspectTransfer(claudeExport([c],{includeNotes:true})).cards[0].notes).toBe('private')
  expect(inspectTransfer('\x60\x60\x60json\n'+claudeExport([c])+'\n\x60\x60\x60').cards[0].id).toBe(c.id)
  expect(planTransfer({cards:[c],invalid:0},[c],new Map()).report.duplicates).toBe(1)
 })
 it('uses injected private port only and verifies failed writes',async()=>{
  let stored:string|null=null
  const port=createArchive({readPrivate:async()=>stored,writePrivate:async value=>{stored=value}})
  const c={...newCard(),fullName:'Example'}
  await port.save([c]);expect(await port.load()).toHaveLength(1)
  await expect(createArchive({readPrivate:async()=>null,writePrivate:async()=>{}}).save([c])).rejects.toThrow()
 })
})
