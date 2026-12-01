import {z} from 'zod'
import {parseFullBackup} from './export'
import {backupCardLimit} from './file-contract'
import {bridgeLimits,parseVcf} from './contact-bridge'
import {vaultPlainLimit} from './vault-limits'
import type {readFullSnapshot} from './backup'
export type Scope='full'|'light'
export type Snapshot=Awaited<ReturnType<typeof readFullSnapshot>>
const manifest=z.object({version:z.literal(1),appVersion:z.string().min(1).max(80),createdAt:z.iso.datetime(),kind:z.enum(['application','contacts']),scope:z.enum(['full','light']),data:z.unknown()})
export function applicationPayload(snapshot:Snapshot,scope:Scope,date=new Date()){
 if(snapshot.data.length>backupCardLimit||snapshot.tools.length>backupCardLimit)throw new Error('size')
 const without=(c:Snapshot['data'][number])=>{const {photos: _photos,...rest}=c;void _photos;return rest}
 const cards=scope==='full'?snapshot.data:snapshot.data.map(without)
 const personalCards=scope==='full'?snapshot.personal:snapshot.personal.map(p=>({...p,profileImage:undefined,companyLogo:undefined}))
 const archiveTools=scope==='full'?snapshot.tools:snapshot.tools.map(r=>r.kind==='trash'?{...r,card:without(r.card)}:r)
 return {version:1,appVersion:'1.0.0',createdAt:date.toISOString(),kind:'application',scope,data:{format:'kartvizit',version:1,cards,personalCards,networking:snapshot.network,archiveTools}}
}
export function contactsPayload(vcf:string,date=new Date()){
 if(new Blob([vcf]).size>bridgeLimits.bytes)throw new Error('size')
 return {version:1,appVersion:'1.0.0',createdAt:date.toISOString(),kind:'contacts',scope:'full',data:vcf}
}
export function encodePayload(value:unknown){
 // Conservative UTF-8 preflight without building an unbounded JSON string.
 const encoder=new TextEncoder();let total=0
 const add=(n:number)=>{total+=n;if(total>vaultPlainLimit)throw new Error('size')}
 const walk=(v:unknown):void=>{
  if(v===null||typeof v!=='object'){add(encoder.encode(JSON.stringify(v)??'null').length);return}
  add(2)
  if(Array.isArray(v)){for(const item of v){add(1);walk(item)}}
  else for(const [k,item] of Object.entries(v)){if(item!==undefined){add(encoder.encode(JSON.stringify(k)).length+2);walk(item)}}
 }
 walk(value)
 const text=JSON.stringify(value)
 if(text.length>vaultPlainLimit)throw new Error('size')
 const bytes=new TextEncoder().encode(text)
 if(bytes.length>vaultPlainLimit)throw new Error('size')
 return bytes
}
export function validatePayload(value:unknown){
 const m=manifest.parse(value)
 if(m.kind==='contacts'){
  if(m.scope!=='full'||typeof m.data!=='string'||new Blob([m.data]).size>bridgeLimits.bytes)throw new Error('format')
  const parsed=parseVcf(m.data);if(parsed.invalid||!parsed.contacts.length)throw new Error('format')
  return {kind:'contacts' as const,createdAt:m.createdAt,appVersion:m.appVersion,scope:m.scope,vcf:m.data,parsed}
 }
 return {kind:'application' as const,createdAt:m.createdAt,appVersion:m.appVersion,scope:m.scope,...parseFullBackup(m.data)}
}

export function decodePayload(bytes:Uint8Array){
 if(bytes.length>vaultPlainLimit)throw new Error('size')
 return validatePayload(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)))
}
