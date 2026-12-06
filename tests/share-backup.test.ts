import {describe,expect,it} from 'vitest'
import {shareHubTabs} from '../src/features/ShareBackupDialog'
import {productUrl} from '../src/features/Discovery'

describe('P21 S11 share and backup hub',()=>{
 it('keeps only local share and backup tabs',()=>{
  expect(shareHubTabs).toEqual(['share','backup'])
 })
 it('exposes a same-origin product URL for QR transfer without embedding backups',()=>{
  expect(productUrl).toMatch(/^https?:\/\//)
  expect(productUrl).not.toMatch(/account|login|oauth|cloud/i)
 })
})
