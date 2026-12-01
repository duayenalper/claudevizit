import {vaultFileLimit} from './vault-limits'
export const pendingTTL=60*60*1000
export const shareLimit=70*1024*1024
export const shareTextLimit=128*1024
export type IncomingKind='image'|'bridge'|'json'|'vault'|'text'
export type IncomingItem={id:string;kind:IncomingKind;name:string;created:number;blob?:Blob;text?:string}
const idbName='claudevizit-incoming-v1'
function openDB(){return new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open(idbName,1);r.onupgradeneeded=()=>r.result.createObjectStore('items',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function transaction<T>(run:(store:IDBObjectStore,done:(value:T)=>void,fail:()=>void)=>void):Promise<T>{
 const db=await openDB()
 try{return await new Promise<T>((resolve,reject)=>{const tx=db.transaction('items','readwrite');let value:T;tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(new Error('storage'));tx.onabort=()=>reject(new Error('storage'));try{run(tx.objectStore('items'),v=>{value=v},()=>tx.abort())}catch{tx.abort()}})}finally{db.close()}
}
export function listIncoming(now=Date.now()){return transaction<IncomingItem[]>((s,done)=>{const r=s.getAll();r.onsuccess=()=>{const entries=r.result as IncomingItem[];for(const i of entries)if(i.created+pendingTTL<=now)s.delete(i.id);done(entries.filter(i=>i.created+pendingTTL>now))}})}
export function enqueueIncoming(items:IncomingItem[],now=Date.now()){return transaction<void>((s,done,fail)=>{const r=s.getAll();r.onsuccess=()=>{const entries=(r.result as IncomingItem[]).filter(i=>{if(i.created+pendingTTL<=now){s.delete(i.id);return false}return true});const total=[...entries,...items];if(total.length>16||total.reduce((n,i)=>n+(i.blob?.size??new Blob([i.text??'']).size),0)>shareLimit){fail();return}for(const i of items)s.add(i);done(undefined)}})}
export function takeIncoming(ids:string[],now=Date.now()){return transaction<IncomingItem[]>((s,done)=>{const r=s.getAll();r.onsuccess=()=>{const taken:IncomingItem[]=[];for(const i of r.result as IncomingItem[]){if(i.created+pendingTTL<=now||ids.includes(i.id))s.delete(i.id);if(i.created+pendingTTL>now&&ids.includes(i.id))taken.push(i)}done(taken)}})}
export const toFile=(item:IncomingItem)=>new File([item.blob??''],item.name,{type:item.blob?.type})
const utf8=(s:string)=>new TextEncoder().encode(s).length
export async function classifyIncoming(file:File):Promise<IncomingKind>{
 const ext=file.name.split('.').at(-1)?.toLowerCase(),mime=file.type.toLowerCase()
 if(!file.size||file.size>vaultFileLimit)throw new Error('size')
 const bytes=new Uint8Array(await file.slice(0,4096).arrayBuffer()),ascii=(a:number,b:number)=>String.fromCharCode(...bytes.slice(a,b))
 const text=new TextDecoder().decode(bytes).replace(/^\uFEFF/,'').trimStart()
 const generic=!mime||mime==='application/octet-stream'
 if(['jpg','jpeg','png','webp'].includes(ext??'')){
  const actual=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpeg':bytes[0]===137&&ascii(1,4)==='PNG'?'png':ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'?'webp':''
  if(!actual||actual!==(ext==='jpg'?'jpeg':ext)||!generic&&mime!=='image/'+actual||file.size>25*1024*1024)throw new Error('format');return 'image'
 }
 if(ext==='heic'||ext==='heif'){if(ascii(4,8)!=='ftyp'||!/heic|heif|heix|hevc|hevx|mif1|msf1/.test(ascii(8,64))||!generic&&!['image/heic','image/heif'].includes(mime)||file.size>25*1024*1024)throw new Error('format');return 'image'}
 if(ext==='cvault'){if(ascii(0,8)!=='CVAULT01'||file.size<52||!generic)throw new Error('format');return 'vault'}
 if(file.size>50*1024*1024)throw new Error('size')
 if(ext==='vcf'&&/^BEGIN:VCARD/i.test(text)&&(generic||['text/vcard','text/x-vcard','text/plain'].includes(mime)))return 'bridge'
 if(ext==='xlsx'&&bytes[0]===80&&bytes[1]===75&&(generic||mime==='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'))return 'bridge'
 if(ext==='csv'&&!text.includes('\0')&&!/^\s*</.test(text)&&(generic||['text/csv','text/plain','application/vnd.ms-excel'].includes(mime)))return 'bridge'
 if(ext==='json'&&text.startsWith('{')&&(generic||['application/json','text/plain'].includes(mime)))return 'json'
 if(ext==='txt'&&(generic||mime==='text/plain')&&file.size<=shareTextLimit&&!text.includes('\0'))return 'text'
 throw new Error('format')
}
export async function prepareIncoming(data:FormData,now=Date.now()){
 const items:IncomingItem[]=[]
 const files=data.getAll('files')
 if(files.length>8)throw new Error('limit')
 let bytes=0
 for(const file of files){if(typeof file==='string')throw new Error('format');bytes+=file.size;if(bytes>shareLimit)throw new Error('limit');const kind=await classifyIncoming(file);items.push({id:crypto.randomUUID(),kind,name:file.name.slice(0,250),created:now,blob:file})}
 const text=['title','text','url'].map(k=>{const val=data.get(k);return typeof val==='string'?val:''}).filter(Boolean).join('\n')
 if(utf8(text)>shareTextLimit)throw new Error('size')
 if(text.trim())items.push({id:crypto.randomUUID(),kind:'text',name:'Text',created:now,text})
 if(!items.length)throw new Error('empty')
 return items
}
// Read only the bounded local POST body, then parse multipart; never forward to fetch().
export async function receiveShare(request:Request,scope:string){
 const redirect=(state:string)=>Response.redirect(new URL('?incoming='+state,scope).href,303)
 try{
  if(!request.headers.get('content-type')?.startsWith('multipart/form-data;')||Number(request.headers.get('content-length'))>shareLimit+1024*1024||!request.body)return redirect('error')
  const reader=request.body.getReader(),chunks:Uint8Array<ArrayBuffer>[]=[];let size=0
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>shareLimit+1024*1024){await reader.cancel();return redirect('error')}chunks.push(new Uint8Array(value))}}finally{reader.releaseLock()}
  const form=await new Response(new Blob(chunks),{headers:{'content-type':request.headers.get('content-type')!}}).formData()
  await enqueueIncoming(await prepareIncoming(form));return redirect('ready')
 }catch{return redirect('error')}
}
