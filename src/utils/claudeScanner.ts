/**
 * Claude-assisted card scan helpers.
 * Local-first: never upload images or API keys. Mode B uses the same
 * Claude Artifact / Claude.ai transfer contract as ClaudeScan (manual paste).
 */
import {BusinessCardParser} from '../services/parser'
import {newCard,type Card} from '../services/card-contract'
import {extractionDrafts,extractionPrompt} from '../services/claude-extraction'

export {extractionPrompt}

export type ScanFields={
  fullName:string
  jobTitle:string
  company:string
  phone:string
  email:string
  website:string
  address:string
}

export const emptyFields=():ScanFields=>({fullName:'',jobTitle:'',company:'',phone:'',email:'',website:'',address:''})

export function fieldsFromCard(card:Card):ScanFields{
  return {
    fullName:card.fullName||[card.firstName,card.lastName].filter(Boolean).join(' '),
    jobTitle:card.jobTitle||'',
    company:card.company||'',
    phone:card.phoneNumbers[0]?.number||'',
    email:card.emailAddresses[0]||'',
    website:card.websites[0]||'',
    address:card.addresses[0]?[card.addresses[0].street,card.addresses[0].city,card.addresses[0].postalCode,card.addresses[0].country].filter(Boolean).join(', '):'',
  }
}

export function cardFromFields(fields:ScanFields):Card{
  const card=newCard()
  card.fullName=fields.fullName.trim()
  card.jobTitle=fields.jobTitle.trim()
  card.company=fields.company.trim()
  if(fields.phone.trim())card.phoneNumbers=[{number:fields.phone.trim(),kind:'work'}]
  if(fields.email.trim())card.emailAddresses=[fields.email.trim()]
  if(fields.website.trim())card.websites=[fields.website.trim()]
  if(fields.address.trim())card.addresses=[{street:fields.address.trim(),city:'',country:'',postalCode:''}]
  card.importSource='text'
  return card
}

export function applyClaudeJson(text:string):{fields:ScanFields;warnings:string[]}{
  const drafts=extractionDrafts(text)
  const first=drafts[0]
  return {fields:fieldsFromCard(first.card),warnings:first.uncertain}
}

/** Compatibility projection only. The card editor uses the complete parser result. */
export function fieldsFromOcrText(raw:string):ScanFields{
  return fieldsFromCard(new BusinessCardParser().parse({text:raw,confidence:0,lines:[]}))
}

export function fieldsToVcf(fields:ScanFields):string{
  const esc=(v:string)=>v.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;')
  const lines=['BEGIN:VCARD','VERSION:3.0',`FN:${esc(fields.fullName||'Contact')}`]
  if(fields.company)lines.push(`ORG:${esc(fields.company)}`)
  if(fields.jobTitle)lines.push(`TITLE:${esc(fields.jobTitle)}`)
  if(fields.phone)lines.push(`TEL;TYPE=WORK,VOICE:${esc(fields.phone)}`)
  if(fields.email)lines.push(`EMAIL;TYPE=INTERNET:${esc(fields.email)}`)
  if(fields.website)lines.push(`URL:${esc(fields.website)}`)
  if(fields.address)lines.push(`ADR;TYPE=WORK:;;${esc(fields.address)};;;;`)
  lines.push('END:VCARD')
  return lines.join('\r\n')
}
