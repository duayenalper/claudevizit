import {describe,expect,it} from 'vitest'
import {manualKeys,matchKeys} from '../src/services/question-bank/answerKey'
import {analyzePage,normalizeRegion,suggestions} from '../src/services/question-bank/detection'
import {validateDraft} from '../src/services/question-bank/export'
import type {QuestionDraft} from '../src/services/question-bank/types'

describe('QuestionPrep shared detection contracts',()=>{
 it('uses printed numbers, not positions, for explicit answer keys',()=>{
  const keys=manualKeys('1-A, 3-C')
  const matches=matchKeys([{id:'a',number:1},{id:'b',number:2},{id:'c',number:3}],keys)
  expect(matches.a.letter).toBe('A');expect(matches.b.status).toBe('missing');expect(matches.c.letter).toBe('C')
 })
 it('recognizes conflicts without guessing',()=>{
  const matches=matchKeys([{id:'a',number:1}],manualKeys('1-A, 1-B'))
  expect(matches.a.status).toBe('ambiguous')
  expect(matches.a.letter).toBeUndefined()
 })
 it('uses the four-choice layout and rejects key pages as questions',()=>{
  const items=[{text:'1. Example question',x:.08,y:.12},{text:'A) One',x:.08,y:.18},{text:'B) Two',x:.08,y:.22},{text:'C) Three',x:.08,y:.26},{text:'D) Four',x:.08,y:.30}]
  const page=analyzePage(0,items,items.map(i=>i.text).join('\n'),undefined,'pdf').page
  expect(page.regions).toHaveLength(1);expect(page.regions[0].choiceCount).toBe(4)
  const key=analyzePage(1,[{text:'Answer key',x:.1,y:.1},{text:'1-B',x:.1,y:.2}],'Answer key\n1-B',undefined,'pdf').page
  expect(key.isAnswerKey).toBe(true);expect(key.regions).toHaveLength(0)
 })
 it('requires explicit review and a valid answer among the choices',()=>{
  const draft:QuestionDraft={id:'one',regions:[{page:0,x:.1,y:.1,w:.8,h:.2}],sourceNumber:1,section:'General',choiceCount:4,answer:'B',reviewed:false}
  expect(suggestions([draft],manualKeys('1-B')).one.letter).toBe('B')
  expect(()=>validateDraft(draft,1)).toThrow('review')
  expect(()=>validateDraft({...draft,reviewed:true,answer:'E'},1)).toThrow('review')
  expect(()=>validateDraft({...draft,reviewed:true},1)).not.toThrow()
  expect(()=>normalizeRegion({page:0,x:1,y:0,w:.5,h:.5})).toThrow('region')
 })
})
