import {describe,expect,it} from 'vitest'
import {isQuickDrawerTool,quickDrawerTools} from '../src/features/QuickToolDrawer'

describe('quick tool drawer allowlist',()=>{
 it('accepts only the single-step home tools',()=>{
  expect(quickDrawerTools).toEqual(['compress','convert','target','text-ocr','quick-qr'])
  for(const id of quickDrawerTools)expect(isQuickDrawerTool(id)).toBe(true)
  expect(isQuickDrawerTool('pdf-create')).toBe(false)
  expect(isQuickDrawerTool('my-card')).toBe(false)
  expect(isQuickDrawerTool('batch-compress')).toBe(false)
 })
})
