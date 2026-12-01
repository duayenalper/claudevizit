import type {PDFDocument,PDFPage} from 'pdf-lib'
import type {PDFDocumentProxy,PDFPageProxy} from 'pdfjs-dist'
import {transformImage,inspectImage,extension,type ImageMime} from './image-tools'
export const pdfLimits={inputBytes:50*1024*1024,totalBytes:80*1024*1024,pages:100,images:20,outputBytes:50*1024*1024,pixels:12_000_000,edge:8192}
export type Rotation=0|90|180|270
export type PageSize='A4'|'A5'|'Letter'|'auto'
export type Orientation='portrait'|'landscape'|'auto'
export type PdfOptions={size:PageSize;orientation:Orientation;margin:number;quality:number}
export type PdfSource={file:File;count:number}
export type PageRef={source:PdfSource;index:number;rotation:Rotation;id:string}
export type ImageRef={file:File;rotation:Rotation}
export type Progress=(done:number,total:number)=>void
const writer=()=>import('pdf-lib')
const reader=()=>import('pdfjs-dist/legacy/build/pdf.mjs')
const resourceRoot=()=>new URL(import.meta.env.BASE_URL+'pdf-assets/6.5.438/',location.origin).href
export function parsePages(input:string,count:number):number[]{
 if(!Number.isSafeInteger(count)||count<1||count>pdfLimits.pages)throw Error('pages')
 const value=input.trim().toLowerCase()
 if(['all','odd','even'].includes(value))return Array.from({length:count},(_,i)=>i).filter(i=>value==='all'||(value==='odd'?i%2===0:i%2===1))
 const result:number[]=[],seen=new Set<number>()
 for(const token of value.split(',')){
  const m=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
  if(!m)throw Error('range')
  const a=Number(m[1]),b=Number(m[2]??m[1])
  if(a<1||b<a||b>count||!Number.isSafeInteger(a)||!Number.isSafeInteger(b))throw Error('range')
  for(let i=a-1;i<b;i++){if(seen.has(i))throw Error('overlap');seen.add(i);result.push(i)}
 }
 if(!result.length)throw Error('range')
 return result
}
export function placement(width:number,height:number,options:PdfOptions){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Number.isFinite(options.margin)||options.margin<0||options.margin>100)throw Error('dimensions')
 const sizes={A4:[595.28,841.89],A5:[419.53,595.28],Letter:[612,792],auto:[width*.75+2*options.margin,height*.75+2*options.margin]}
 let [w,h]=sizes[options.size]
 if(options.orientation==='landscape'&&w<h||options.orientation==='portrait'&&w>h||options.orientation==='auto'&&width>height&&w<h||options.orientation==='auto'&&width<=height&&w>h)[w,h]=[h,w]
 const scale=Math.min((w-2*options.margin)/width,(h-2*options.margin)/height)
 if(!Number.isFinite(scale)||scale<=0||w>14400||h>14400)throw Error('dimensions')
 const dw=width*scale,dh=height*scale
 return {width:w,height:h,x:(w-dw)/2,y:(h-dh)/2,drawWidth:dw,drawHeight:dh}
}
export async function validatePdf(file:File,signal?:AbortSignal){
 signal?.throwIfAborted()
 if(file.size<8||file.size>pdfLimits.inputBytes)throw Error('pdf-size')
 const header=new TextDecoder().decode(await file.slice(0,1024).arrayBuffer())
 if(!header.startsWith('%PDF-'))throw Error('pdf-format')
 signal?.throwIfAborted()
}
async function loadWriter(file:File,signal?:AbortSignal){
 await validatePdf(file,signal)
 const {PDFDocument}=await writer(),data=await file.arrayBuffer();signal?.throwIfAborted()
 const doc=await PDFDocument.load(data,{ignoreEncryption:false,updateMetadata:false,throwOnInvalidObject:true})
 signal?.throwIfAborted()
 if(doc.getPageCount()<1||doc.getPageCount()>pdfLimits.pages)throw Error('pdf-pages')
 return doc
}
export async function inspectPdf(file:File,signal?:AbortSignal):Promise<PdfSource>{
 const doc=await loadWriter(file,signal)
 const count=doc.getPageCount()
 // Independently confirm the parser sees the same number; no native viewer or actions.
 await withReader(file,signal,async d=>{if(d.numPages!==count)throw Error('page-count')})
 return {file,count}
}
export function pageRefs(source:PdfSource):PageRef[]{return Array.from({length:source.count},(_,index)=>({source,index,rotation:0,id:crypto.randomUUID()}))}
export async function preparePdfResources(signal:AbortSignal,progress:Progress){
 if(!navigator.serviceWorker?.controller||!('caches' in globalThis))throw Error('offline cache unavailable');const api=await reader();await writer();signal.throwIfAborted()
 const root=resourceRoot();api.GlobalWorkerOptions.workerSrc=root+'pdf.worker.min.mjs'
 const response=await fetch(root+'manifest.json',{signal});if(!response.ok)throw Error('resources')
 const files=await response.json() as string[];const cache=await caches.open('claudevizit-pdf-runtime-v1');await cache.put(root+'manifest.json',new Response(JSON.stringify(files),{headers:{'Content-Type':'application/json'}}));const chunks=performance.getEntriesByType('resource').map(entry=>entry.name).filter(name=>new URL(name).origin===location.origin&&/\/assets\/pdf-(reader|writer)-[\w-]+\.js$/.test(new URL(name).pathname));for(const chunk of new Set(chunks)){const res=await fetch(chunk,{signal});if(!res.ok)throw Error('resources');await cache.put(chunk,res)}
 for(const [i,file] of files.entries()){signal.throwIfAborted();const res=await fetch(root+file,{signal});if(!res.ok)throw Error('resources');await cache.put(root+file,res);progress(i+1,files.length)}
}
export async function withReader<T>(file:File,signal:AbortSignal|undefined,fn:(doc:PDFDocumentProxy)=>Promise<T>):Promise<T>{
 await validatePdf(file,signal)
 const api=await reader(),root=resourceRoot();api.GlobalWorkerOptions.workerSrc=root+'pdf.worker.min.mjs'
 const data=await file.arrayBuffer();signal?.throwIfAborted()
 const task=api.getDocument({data,cMapUrl:root+'cmaps/',cMapPacked:true,standardFontDataUrl:root+'standard_fonts/',wasmUrl:root+'wasm/',iccUrl:root+'iccs/',stopAtErrors:true,useSystemFonts:false,disableFontFace:false,useWorkerFetch:true})
 const abort=()=>{void task.destroy().catch(()=>{})}
 signal?.addEventListener('abort',abort,{once:true})
 try{const doc=await task.promise;signal?.throwIfAborted();if(doc.numPages<1||doc.numPages>pdfLimits.pages)throw Error('pdf-pages');return await fn(doc)}
 finally{signal?.removeEventListener('abort',abort);await task.destroy().catch(()=>{})}
}
export async function verifyOutput(doc:PDFDocument,name:string,expected:number,signal?:AbortSignal){
 signal?.throwIfAborted()
 const bytes=await doc.save({useObjectStreams:true});signal?.throwIfAborted()
 if(bytes.length>pdfLimits.outputBytes)throw Error('output-size')
 const {PDFDocument}=await writer(),reopened=await PDFDocument.load(bytes,{updateMetadata:false})
 if(!expected||reopened.getPageCount()!==expected)throw Error('page-count')
 return new File([new Uint8Array(bytes)],name,{type:'application/pdf'})
}
export async function copyPdfPages(refs:PageRef[],signal?:AbortSignal,progress?:Progress){
 if(!refs.length||refs.length>pdfLimits.pages)throw Error('pdf-pages')
 const unique=new Set(refs.map(r=>r.source.file))
 if([...unique].reduce((n,f)=>n+f.size,0)>pdfLimits.totalBytes)throw Error('pdf-size')
 const {PDFDocument,PDFName,degrees}=await writer(),out=await PDFDocument.create(),loaded=new Map<File,PDFDocument>()
 for(const [i,ref] of refs.entries()){
  signal?.throwIfAborted();let src=loaded.get(ref.source.file)
  if(!src){src=await loadWriter(ref.source.file,signal);loaded.set(ref.source.file,src)}
  if(ref.index<0||ref.index>=src.getPageCount()||!Number.isInteger(ref.index))throw Error('range')
  const [page]=await out.copyPages(src,[ref.index])
  // Page content stays vector/text; document-level and interactive features are intentionally not carried.
  page.node.delete(PDFName.of('AA'));page.node.delete(PDFName.of('Annots'))
  page.setRotation(degrees((page.getRotation().angle+ref.rotation)%360));out.addPage(page);progress?.(i+1,refs.length)
 }
 return verifyOutput(out,'document.pdf',refs.length,signal)
}
export async function imagesToPdf(images:ImageRef[],options:PdfOptions,signal?:AbortSignal,progress?:Progress){
 if(!images.length||images.length>pdfLimits.images||images.reduce((n,x)=>n+x.file.size,0)>pdfLimits.totalBytes)throw Error('pdf-size')
 const {PDFDocument}=await writer(),out=await PDFDocument.create()
 for(const [i,image] of images.entries()){
  signal?.throwIfAborted()
  const encoded=await transformImage(image.file,{mime:'image/jpeg',quality:options.quality,background:'#ffffff',rotation:image.rotation,resize:{mode:'long',value:2400}},signal)
  const jpeg=await out.embedJpg(await encoded.file.arrayBuffer()),p=placement(jpeg.width,jpeg.height,options)
  const page=out.addPage([p.width,p.height]);page.drawImage(jpeg,{x:p.x,y:p.y,width:p.drawWidth,height:p.drawHeight});progress?.(i+1,images.length)
 }
 return verifyOutput(out,'images.pdf',images.length,signal)
}
export async function renderPage(page:PDFPageProxy,rotation:Rotation,dpi:number,mime:ImageMime,quality:number,signal?:AbortSignal):Promise<{file:File;width:number;height:number;pageWidth:number;pageHeight:number}>{
 signal?.throwIfAborted()
 if(!Number.isFinite(dpi)||dpi<24||dpi>300)throw Error('dpi')
 const angle=(page.rotate+rotation)%360,base=page.getViewport({scale:1,rotation:angle}),viewport=page.getViewport({scale:dpi/72,rotation:angle})
 const width=Math.ceil(viewport.width),height=Math.ceil(viewport.height)
 if(width<1||height<1||width*height>pdfLimits.pixels||Math.max(width,height)>pdfLimits.edge)throw Error('pixels')
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
 const task=page.render({canvas,viewport,background:'#ffffff',annotationMode:0})
 const cancel=()=>task.cancel()
 signal?.addEventListener('abort',cancel,{once:true})
 try{await task.promise;signal?.throwIfAborted();const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('encoder')),'image/png'))
  const file=new File([blob],'page.png',{type:'image/png'})
  const result=await transformImage(file,{mime,quality,background:'#ffffff',rotation:0,resize:{mode:'original'}},signal)
  return {...result,file:new File([result.file],'page-'+page.pageNumber+'.'+extension(mime),{type:mime}),pageWidth:base.width,pageHeight:base.height}
 }finally{signal?.removeEventListener('abort',cancel);canvas.width=canvas.height=0;page.cleanup()}
}
export async function renderRef(ref:PageRef,dpi:number,mime:ImageMime,quality:number,signal?:AbortSignal){
 return withReader(ref.source.file,signal,async doc=>renderPage(await doc.getPage(ref.index+1),ref.rotation,dpi,mime,quality,signal))
}
export async function eachPdfPage<T>(refs:PageRef[],signal:AbortSignal|undefined,fn:(page:PDFPageProxy,ref:PageRef,i:number)=>Promise<T>):Promise<T[]>{
 const result:T[]=[]
 if(!refs.length||refs.length>pdfLimits.pages)throw Error('pdf-pages')
 for(let i=0;i<refs.length;){
  const source=refs[i].source.file,start=i
  while(i<refs.length&&refs[i].source.file===source)i++
  await withReader(source,signal,async doc=>{
   for(let j=start;j<i;j++){signal?.throwIfAborted();const page=await doc.getPage(refs[j].index+1);try{result.push(await fn(page,refs[j],j))}finally{page.cleanup()}}
  })
 }
 return result
}
export async function extractPdfText(refs:PageRef[],signal?:AbortSignal,progress?:Progress){
 return eachPdfPage(refs,signal,async(page,_,i)=>{const result=await page.getTextContent();signal?.throwIfAborted();const text=result.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join('').trim();progress?.(i+1,refs.length);return text})
}
export async function rasterPdf(refs:PageRef[],dpi:number,quality:number,signal?:AbortSignal,progress?:Progress){
 const {PDFDocument}=await writer(),out=await PDFDocument.create()
 await eachPdfPage(refs,signal,async(page,ref,i)=>{
  const rendered=await renderPage(page,ref.rotation,dpi,'image/jpeg',quality,signal)
  const jpeg=await out.embedJpg(await rendered.file.arrayBuffer())
  const target:PDFPage=out.addPage([rendered.pageWidth,rendered.pageHeight]);target.drawImage(jpeg,{x:0,y:0,width:rendered.pageWidth,height:rendered.pageHeight});progress?.(i+1,refs.length)
 })
 return verifyOutput(out,'rasterized.pdf',refs.length,signal)
}
export async function imagePreview(file:File,signal?:AbortSignal){await inspectImage(file,signal);return transformImage(file,{mime:'image/jpeg',quality:.7,background:'#ffffff',rotation:0,resize:{mode:'long',value:350}},signal)}

// Used by workflow preflight: never claim readiness from a stale UI flag.
export async function pdfResourcesReady(){
 if(!navigator.serviceWorker?.controller||!('caches' in globalThis))return false
 try{const root=resourceRoot(),cache=await caches.open('claudevizit-pdf-runtime-v1'),manifest=await cache.match(root+'manifest.json');if(!manifest?.ok)return false
 const files=await manifest.json() as string[]
 if(!Array.isArray(files)||!files.length||!files.includes('pdf.worker.min.mjs'))return false
 for(const file of files){if(typeof file!=='string'||!(await cache.match(root+file))?.ok)return false}
 await reader();await writer();return true
 }catch{return false}
}
