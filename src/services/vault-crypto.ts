import {zipSync,Unzip,UnzipInflate} from 'fflate'
import {vaultPlainLimit,vaultFileLimit} from "./vault-limits"
export {vaultPlainLimit,vaultFileLimit} from "./vault-limits"
export const vaultIterations=600000
const magic=new TextEncoder().encode('CVAULT01')
const headerLength=36
const entry='vault.json'
const validPass=(password:string)=>{const size=new TextEncoder().encode(password).length;if(!size||size>4096)throw new Error('password')}
async function key(password:string,salt:Uint8Array<ArrayBuffer>,usage:KeyUsage){
 validPass(password)
 const bytes=new TextEncoder().encode(password)
 try{const raw=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveKey']);return await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:vaultIterations},raw,{name:'AES-GCM',length:256},false,[usage])}finally{bytes.fill(0)}
}
export function zipPayload(bytes:Uint8Array<ArrayBuffer>){
 if(bytes.byteLength>vaultPlainLimit)throw new Error('size')
 return zipSync({[entry]:bytes},{level:3})
}
export function unzipPayload(bytes:Uint8Array<ArrayBuffer>){
 if(bytes.length<22||bytes.length>vaultFileLimit)throw new Error('format')
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),end=bytes.length-22
 if(v.getUint32(end,true)!==0x06054b50||v.getUint16(end+4,true)||v.getUint16(end+6,true)||v.getUint16(end+8,true)!==1||v.getUint16(end+10,true)!==1||v.getUint16(end+20,true))throw new Error('format')
 const central=v.getUint32(end+16,true),size=v.getUint32(end+12,true)
 if(central+size!==end||size<46||central<30||central+46>end||v.getUint32(central,true)!==0x02014b50||v.getUint32(central+42,true)!==0)throw new Error('format')
 const expanded=v.getUint32(central+24,true)
 if(expanded>vaultPlainLimit)throw new Error('size')
 let seen=0,total=0,done=false
 const output=new Uint8Array(expanded)
 const unzip=new Unzip(file=>{
  if(++seen!==1||file.name!==entry||file.originalSize!==expanded||file.size===undefined||file.size>vaultFileLimit||![0,8].includes(file.compression))throw new Error('format')
  file.ondata=(error,chunk,final)=>{
   if(error)throw new Error('format')
   total+=chunk.length;if(total>expanded)throw new Error('size')
   output.set(chunk,total-chunk.length);if(final)done=true
  };file.start()
 })
 unzip.register(UnzipInflate)
 for(let i=0;i<central;i+=4096)unzip.push(bytes.subarray(i,Math.min(central,i+4096)),i+4096>=central)
 if(seen!==1||!done||total!==expanded)throw new Error('format')
 return output
}
export async function seal(plain:Uint8Array<ArrayBuffer>,password:string,progress?:(stage:string)=>void){
 validPass(password);progress?.('compress')
 const zipped=zipPayload(plain)
 if(zipped.length+headerLength+16>vaultFileLimit)throw new Error('size')
 progress?.('encrypt')
 const header=new Uint8Array(headerLength);header.set(magic);header.set(crypto.getRandomValues(new Uint8Array(16)),8);header.set(crypto.getRandomValues(new Uint8Array(12)),24)
 const k=await key(password,header.slice(8,24),'encrypt')
 try{const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv:header.slice(24),additionalData:header,tagLength:128},k,zipped);return new Blob([header,encrypted],{type:'application/octet-stream'})}finally{zipped.fill(0)}
}
export async function unseal(file:Blob,password:string,progress?:(stage:string)=>void){
 if(file.size<headerLength+16||file.size>vaultFileLimit)throw new Error('size')
 const header=new Uint8Array(await file.slice(0,headerLength).arrayBuffer())
 if(!magic.every((b,i)=>header[i]===b))throw new Error('format')
 progress?.('decrypt')
 const k=await key(password,header.slice(8,24),'decrypt')
 let decrypted:ArrayBuffer
 try{decrypted=await crypto.subtle.decrypt({name:'AES-GCM',iv:header.slice(24),additionalData:header,tagLength:128},k,await file.slice(headerLength).arrayBuffer())}catch{throw new Error('authentication')}
 progress?.('expand')
 const zipped=new Uint8Array(decrypted)
 try{return unzipPayload(zipped)}finally{zipped.fill(0)}
}
