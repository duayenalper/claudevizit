import { imageFormat,openImage } from './image-decode'
import { inspectImage, transformImage, dimensions, type ImageMime, type Resize } from './image-tools'
import { zip } from 'fflate'

import type {BatchMode} from './batch-modes'
export {batchModes,type BatchMode} from './batch-modes'
export const batchLimits={files:100,input:80*1024*1024,output:50*1024*1024,pdfFiles:20}
export type BatchOptions={mode:BatchMode;mime:ImageMime;quality:number;resize:Resize;fit:'contain'|'pad'|'crop';target:number;allowResize:boolean;keepSmall:boolean;background:string;language:'tur'|'eng'|'tur+eng';watermark:string;logo?:File;watermarkSize:number;color:string;opacity:number;rotation:number;position:'center'|'bottom'|'top';base:string;prefix:string;suffix:string;numbered:boolean;date:boolean;resolution:boolean;formatName:boolean;pdfConsent:boolean}
export type BatchRow={id:string;source:File;status:'waiting'|'validating'|'processing'|'done'|'failed'|'cancelled';output?:File;error?:string;note?:string;ms?:number;width?:number;height?:number}
export type BatchResult={file:File;note?:string;width?:number;height?:number}
export const defaultBatch=(mode:BatchMode):BatchOptions=>({mode,mime:'image/jpeg',quality:.8,resize:{mode:'long',value:1200},fit:'contain',target:500000,allowResize:true,keepSmall:true,background:'#ffffff',language:'tur+eng',watermark:'',watermarkSize:.7,color:'#ffffff',opacity:.7,rotation:0,position:'center',base:'',prefix:'',suffix:'',numbered:false,date:false,resolution:false,formatName:false,pdfConsent:false})
export const pdfMode=(mode:BatchMode)=>mode==='batch-pdf-text'||mode==='batch-pdf-clean'
export const compatible=(file:File,mode:BatchMode)=>mode==='batch-rename'||(pdfMode(mode)?/\.pdf$/i.test(file.name)||file.type==='application/pdf':/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)||/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type))
export function safeName(value:string){
 const cleaned=Array.from(value.normalize('NFC')).map(c=>c.codePointAt(0)!<32||c.codePointAt(0)===127||/[\\/:*?"<>|]/.test(c)?'_':c).join('').trim().replace(/^\.+|[. ]+$/g,'')
 let name='',bytes=0
 for(const c of cleaned){const size=new TextEncoder().encode(c).length;if(bytes+size>180)break;name+=c;bytes+=size}
 name=name.replace(/[. ]+$/g,'')||'file'
 return /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name)?'_'+name:name
}
export function outputName(source:File,result:BatchResult,o:BatchOptions,index:number,used:Set<string>){
 const ext=result.file.name.match(/\.([a-z0-9]{1,12})$/i)?.[1].toLowerCase()??(o.mode==='batch-rename'?'':'bin')
 const original=source.name.replace(/\.[^.]*$/,'')
 const parts=[o.prefix,o.base||original,o.suffix,o.numbered?String(index+1).padStart(3,'0'):'',o.date?new Date().toISOString().slice(0,10):'',o.resolution&&result.width?result.width+'x'+result.height:'',o.formatName?ext:''].filter(Boolean)
 const stem=safeName(parts.join('-'));const ending=ext?'.'+ext:'';let name=stem+ending,n=2
 while(used.has(name.toLocaleLowerCase('en-US')))name=stem+'-'+n+++ending
 used.add(name.toLocaleLowerCase('en-US'));return name
}
export function addBatch(rows:BatchRow[],files:File[],mode:BatchMode){
 const max=pdfMode(mode)?batchLimits.pdfFiles:batchLimits.files
 if(rows.length+files.length>max||[...rows.map(x=>x.source),...files].reduce((n,f)=>n+f.size,0)>batchLimits.input)throw Error('input-limit')
 return [...rows,...files.filter((f,i)=>files.indexOf(f)===i&&!rows.some(r=>r.source===f)).map(source=>({id:crypto.randomUUID(),source,status:'waiting' as const}))]
}
export async function processBatchFile(file:File,o:BatchOptions,signal:AbortSignal):Promise<BatchResult>{
 signal.throwIfAborted();if(!file.size||file.size>50*1024*1024)throw Error('size')
 if(!compatible(file,o.mode))throw Error('format')
 if(o.mode==='batch-rename')return {file}
 if(pdfMode(o.mode)){
 const p=await import('./pdf-engine'),source=await p.inspectPdf(file,signal)
 if(o.mode==='batch-pdf-clean'){if(!o.pdfConsent)throw Error('consent');const result=await (await import('./privacy-engine')).pdfMetadata(file,true,signal);if(!result.file)throw Error('metadata verification');return {file:result.file,note:'verified-info-xmp'}}
 const pages=await p.extractPdfText(p.pageRefs(source),signal);if(!pages.some(t=>t.trim()))throw Error('no-text-layer');const text=pages.map((t,i)=>'--- Page '+(i+1)+' ---\n'+t).join('\n\n');return {file:new File([text],'text.txt',{type:'text/plain'}),note:pages.some(t=>!t.trim())?'some-pages-no-text':undefined}
 }
 if(o.mode==='batch-clean'){const p=await import('./privacy-engine'),output=await p.cleanImage(file,signal),info=await inspectImage(output,signal);return {file:output,note:'verified-exif-iptc-xmp',width:info.width,height:info.height}}
 if(o.mode==='batch-inspect'){const m=await (await import('./privacy-engine')).inspectMetadata(file,signal);return {file:new File([JSON.stringify({format:m.format,width:m.width,height:m.height,status:m.status,exif:m.exif,iptc:m.iptc,xmp:m.xmp,gps:m.gps},null,2)],'metadata.json',{type:'application/json'})}}
 if(o.mode==='batch-watermark'){
 if(Math.abs(o.rotation)>45)throw Error('rotation')
 if(o.logo)await inspectImage(o.logo,signal);
 if(!o.watermark.trim()&&!o.logo)throw Error('watermark')
 const privacy=await import('./privacy-engine'),info=await privacy.inspectMetadata(file,signal),angle=Math.abs(o.rotation)*Math.PI/180
 if(!Number.isFinite(o.watermarkSize)||o.watermarkSize<.1||o.watermarkSize>.9)throw Error('watermark size')
 const w=o.watermarkSize*info.width,h=.2*info.height,scale=Math.min(1,.9*info.width/(Math.cos(angle)*w+Math.sin(angle)*h),.3*info.height/(Math.sin(angle)*w+Math.cos(angle)*h))
 const width=w*scale/info.width,height=h*scale/info.height,center=o.position==='top'?.2:o.position==='bottom'?.8:.5
 return {file:await privacy.markImage(file,[],{text:o.watermark,image:o.logo,rect:{x:(1-width)/2,y:center-height/2,width,height},color:o.color,opacity:o.opacity,rotation:o.rotation},signal),width:info.width,height:info.height}
 }
 if(o.mode==='batch-ocr'){const info=await inspectImage(file,signal),image=await transformImage(file,{mime:'image/png',quality:1,background:'#ffffff',rotation:0,resize:{mode:'long',value:2400}},signal);const result=await (await import('./ocr')).ocr.recognize(image.file,o.language,()=>{},signal,undefined,'document');if(!result.text.trim())throw Error('empty-ocr');return {file:new File([result.text],'text.txt',{type:'text/plain'}),width:info.width,height:info.height}}
 if(o.mode==='batch-compress'||o.mode==='batch-convert'){
 const result=await transformImage(file,{mime:o.mime,quality:o.quality,background:o.background,rotation:0,resize:{mode:'original'}},signal)
 return {file:result.file,width:result.width,height:result.height,note:result.file.size>file.size?'larger':undefined}
 }
 const info=await inspectImage(file,signal)
 if(o.mode==='batch-target'&&(!Number.isSafeInteger(o.target)||o.target<1||o.target>25_000_000))throw Error('target')
 if(o.mode==='batch-target'&&o.keepSmall&&file.size<=o.target&&imageFormat(new Uint8Array(await file.slice(0,64).arrayBuffer()))===(o.mime==='image/jpeg'?'jpeg':o.mime.split('/')[1]))return {file:new File([file],'source.'+(o.mime==='image/jpeg'?'jpg':o.mime.split('/')[1]),{type:o.mime}),note:'already-under',width:info.width,height:info.height}
 if(o.mode==='batch-resize'&&o.resize.mode==='dimensions'&&o.fit!=='contain'){
 const size=dimensions(info,{...o.resize,keepRatio:false})
 if(o.fit==='crop'){
 const scale=Math.max(size.width/info.width,size.height/info.height)
 if(scale>1)throw Error('crop-upscale')
 const width=Math.min(info.width,size.width/scale),height=Math.min(info.height,size.height/scale)
 const result=await transformImage(file,{mime:o.mime,quality:o.quality,background:o.background,rotation:0,resize:{mode:'dimensions',...size,keepRatio:false},crop:{x:(info.width-width)/2,y:(info.height-height)/2,width,height}},signal)
 return {file:result.file,width:result.width,height:result.height,note:result.file.size>file.size?'larger':undefined}
 }
 const inner=await transformImage(file,{mime:'image/png',quality:1,background:o.background,rotation:0,resize:{mode:'dimensions',width:Math.min(info.width,size.width),height:Math.min(info.height,size.height),keepRatio:true}},signal)
 const image=await openImage(inner.file)
 const canvas=document.createElement('canvas');canvas.width=size.width;canvas.height=size.height
 try{signal.throwIfAborted();const ctx=canvas.getContext('2d');if(!ctx)throw Error('canvas');ctx.fillStyle=o.background;ctx.fillRect(0,0,size.width,size.height);ctx.drawImage(image,(size.width-inner.width)/2,(size.height-inner.height)/2)
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('encoder')),'image/png'));signal.throwIfAborted()
 const result=await transformImage(new File([blob],'padded.png',{type:'image/png'}),{mime:o.mime,quality:o.quality,background:o.background,rotation:0,resize:{mode:'original'}},signal)
 return {file:result.file,width:result.width,height:result.height,note:result.file.size>file.size?'larger':undefined}
 }finally{canvas.width=canvas.height=0;if('close' in image)image.close()}
 }
 let resize:Resize=o.mode==='batch-resize'?o.resize:{mode:'original'}
 if(resize.mode==='percent')resize={...resize,value:Math.min(100,resize.value)}
 if(resize.mode==='dimensions')resize={mode:'dimensions',width:Math.min(info.width,resize.width),height:Math.min(info.height,resize.height),keepRatio:true}
 const result=await transformImage(file,{mime:o.mime,quality:o.quality,background:o.background,rotation:0,resize,targetBytes:o.mode==='batch-target'?o.target:undefined,allowResize:o.allowResize},signal)
 if(result.targetMet===false)throw Error('target-unmet')
 return {file:result.file,width:result.width,height:result.height,note:result.file.size>file.size?'larger':result.targetMet?'target-met':undefined}
}
export async function runBatch(rows:BatchRow[],options:BatchOptions,signal:AbortSignal,update:(rows:BatchRow[])=>void,processor=processBatchFile){
 if(rows.length>(pdfMode(options.mode)?batchLimits.pdfFiles:batchLimits.files)||rows.reduce((n,r)=>n+r.source.size,0)>batchLimits.input)throw Error('input-limit')
 const current=rows.map(r=>({...r})),used=new Set(current.flatMap(r=>r.output?[r.output.name.toLocaleLowerCase('en-US')]:[]))
 let bytes=current.reduce((n,r)=>n+(r.output?.size??0),0)
 const emit=()=>update(current.map(r=>({...r})))
 for(let i=0;i<current.length;i++){
 const row=current[i];if(row.status!=='waiting')continue
 if(signal.aborted){row.status='cancelled';emit();continue}
 const start=performance.now();row.status='validating';emit()
 try{if(!compatible(row.source,options.mode))throw Error('format');signal.throwIfAborted();row.status='processing';emit();const result=await processor(row.source,options,signal);signal.throwIfAborted()
 if(bytes+result.file.size>batchLimits.output)throw Error('output-limit')
 const name=outputName(row.source,result,options,i,used);row.output=new File([result.file],name,{type:result.file.type});bytes+=row.output.size;row.status='done';row.note=result.note;row.width=result.width;row.height=result.height;row.error=undefined
 }catch(e){row.status=signal.aborted?'cancelled':'failed';row.error=signal.aborted?'cancelled':e instanceof Error&&/^[a-z -]{1,40}$/.test(e.message)?e.message:'processing';row.output=undefined}finally{row.ms=performance.now()-start;emit()}
 }
 return current
}
export const retryBatch=(rows:BatchRow[])=>rows.map(r=>r.status==='failed'||r.status==='cancelled'?{...r,status:'waiting' as const,error:undefined}:r)
export function batchSummary(rows:BatchRow[]){const done=rows.filter(r=>r.status==='done');return {selected:rows.length,processed:rows.filter(r=>r.ms!==undefined).length,done:done.length,failed:rows.filter(r=>r.status==='failed').length,cancelled:rows.filter(r=>r.status==='cancelled').length,input:rows.reduce((n,r)=>n+r.source.size,0),successfulInput:done.reduce((n,r)=>n+r.source.size,0),output:done.reduce((n,r)=>n+(r.output?.size??0),0),ms:rows.reduce((n,r)=>n+(r.ms??0),0)}}
export async function batchZip(rows:BatchRow[],signal:AbortSignal){
 const files=rows.flatMap(r=>r.status==='done'&&r.output?[r.output]:[]);if(!files.length||files.reduce((n,f)=>n+f.size,0)>batchLimits.output)throw Error('zip-limit')
 const data:Record<string,Uint8Array>=Object.create(null)
 for(const file of files){signal.throwIfAborted();if((!file.name||/[\\/:*?"<>|]/.test(file.name)||file.name.startsWith('.')||/[. ]$/.test(file.name)||Array.from(file.name).some(c=>c.codePointAt(0)!<32||c.codePointAt(0)===127)||new TextEncoder().encode(file.name).length>220)||Object.hasOwn(data,file.name))throw Error('zip-name');data[file.name]=new Uint8Array(await file.arrayBuffer())}
 signal.throwIfAborted()
 const result=await new Promise<Uint8Array>((resolve,reject)=>{const cancel=()=>{stop();reject(signal.reason)};const stop=zip(data,{level:0},(err,out)=>{signal.removeEventListener('abort',cancel);if(err)reject(err);else resolve(out)});signal.addEventListener('abort',cancel,{once:true})})
 signal.throwIfAborted();return new File([new Uint8Array(result)],'claudevizit-batch.zip',{type:'application/zip'})
}
export function batchReport(rows:BatchRow[],options:BatchOptions){const {logo,...settings}=options;return JSON.stringify({settings:{...settings,hasLogo:!!logo,watermark:undefined},summary:batchSummary(rows),files:rows.map(r=>({source:r.source.name,output:r.output?.name,inputBytes:r.source.size,outputBytes:r.output?.size,status:r.status,error:r.error,note:r.note,ms:r.ms}))},null,2)}
