/**
 * Claude-assisted card scan helpers.
 * Local-first: never upload images or API keys. Mode B uses the same
 * Claude Artifact / Claude.ai transfer contract as ClaudeScan (manual paste).
 */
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

/** Heuristic local OCR → structured fields (same spirit as card OCR parsers). */
export function fieldsFromOcrText(raw:string):ScanFields{
  const text=raw.replace(/\r/g,'\n').trim()
  const lines=text.split(/\n+/).map(l=>l.trim()).filter(Boolean)
  const email=text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]??''
  const phone=text.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.replace(/\s+/g,' ').trim()??''
  const website=text.match(/(?:https?:\/\/|www\.)[^\s<>"']+/i)?.[0]??''
  const skip=new Set([email.toLowerCase(),phone.toLowerCase(),website.toLowerCase()].filter(Boolean))
  const nameLine=lines.find(l=>!skip.has(l.toLowerCase())&&!/@/.test(l)&&!/^\+?\d/.test(l)&&l.length<60)||''
  const company=lines.find(l=>l!==nameLine&&!skip.has(l.toLowerCase())&&!/@/.test(l)&&l.length<80)||''
  const title=lines.find(l=>l!==nameLine&&l!==company&&!skip.has(l.toLowerCase())&&/(manager|director|engineer|founder|ceo|cto|lead|uzman|müdür|mühendis)/i.test(l))||''
  return {
    fullName:nameLine,
    jobTitle:title,
    company:company===title?'':company,
    phone,
    email,
    website:website.replace(/^www\./i,'https://www.'),
    address:lines.find(l=>/\d/.test(l)&&/(st|street|cad|sok|mah|avenue|blvd|road|ilçe|istanbul|ankara)/i.test(l))||'',
  }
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
