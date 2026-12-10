import {describe,expect,it} from 'vitest'
import {applyClaudeJson,fieldsFromOcrText,fieldsToVcf} from '../src/utils/claudeScanner'
import {cardsToVcf} from '../src/utils/vcard'
import {newCard} from '../src/services/card-contract'

describe('identity shell helpers',()=>{
  it('parses local OCR text into contact fields',()=>{
    const fields=fieldsFromOcrText('Ada Yılmaz\nÜrün Tasarımcısı\nClaudevizit\nada@example.com\n+90 532 000 00 00\nwww.example.com')
    expect(fields.email).toBe('ada@example.com')
    expect(fields.phone).toContain('532')
    expect(fields.website).toMatch(/example\.com/)
    expect(fields.fullName).toBeTruthy()
  })

  it('builds vCard 3.0 text',()=>{
    const vcf=fieldsToVcf({fullName:'Ada Yılmaz',jobTitle:'Designer',company:'Claudevizit',phone:'+905320000000',email:'ada@example.com',website:'https://example.com',address:'İstanbul'})
    expect(vcf).toContain('BEGIN:VCARD')
    expect(vcf).toContain('FN:Ada Yılmaz')
    expect(vcf).toContain('EMAIL;TYPE=INTERNET:ada@example.com')
    expect(vcf).toContain('END:VCARD')
  })

  it('applies Claude extraction JSON',()=>{
    const {fields}=applyClaudeJson(JSON.stringify({cards:[{fullName:'Ada Yılmaz',emailAddresses:['ada@example.com'],phoneNumbers:[{number:'+90532',kind:'mobile'}]}]}))
    expect(fields.fullName).toBe('Ada Yılmaz')
    expect(fields.email).toBe('ada@example.com')
  })

  it('exports cards as vcf file',()=>{
    const card=newCard()
    card.fullName='Test'
    card.emailAddresses=['t@example.com']
    const file=cardsToVcf([card])
    expect(file.type).toBe('text/vcard')
    expect(file.name).toContain('.vcf')
  })
})

it('uses the shared parser for company-first cards',()=>{
 const fields=fieldsFromOcrText('EXAMPLE STUDIO\nDENIZ KAYA\nPRODUCT MANAGER\n+90 532 123 45 67\ndeniz@example.com')
 expect(fields.fullName).toBe('DENIZ KAYA')
 expect(fields.company).toBe('EXAMPLE STUDIO')
 expect(fields.jobTitle).toBe('PRODUCT MANAGER')
})
