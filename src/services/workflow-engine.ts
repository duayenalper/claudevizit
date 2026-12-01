import {addBatch,batchLimits,compatible,defaultBatch,processBatchFile,runBatch,type BatchRow,type BatchResult} from './batch-engine'
import {validateWorkflow,type Workflow,type WorkflowStep} from './workflow-schema'
export type StepEvent={id:string;index:number;kind:WorkflowStep['kind'];status:'processing'|'done'|'failed'|'cancelled';ms?:number}
export const isPdf=(f:File)=>f.type==='application/pdf'||/\.pdf$/i.test(f.name)
export const inputCompatible=(file:File,w:Workflow)=>w.input==='pdf'?isPdf(file):w.input==='document'?(isPdf(file)||compatible(file,'batch-convert')):compatible(file,'batch-convert')&&!isPdf(file)
export const needsConsent=(w:Workflow)=>w.steps.some(s=>s.kind==='pdf-clean'||s.kind==='image'&&s.fit==='crop'||s.kind==='text'&&s.ocrScans)
export function addWorkflowFiles(rows:BatchRow[],files:File[],w:Workflow){const all=[...rows.map(r=>r.source),...files];if(all.filter(isPdf).length>batchLimits.pdfFiles)throw Error('pdf-limit');return addBatch(rows,files,w.input==='pdf'?'batch-pdf-text':'batch-rename')}
export async function executeWorkflow(file:File,definition:Workflow,signal:AbortSignal,consent:boolean,stepEvent:(event:Omit<StepEvent,'id'>)=>void=()=>{}):Promise<BatchResult>{
 const w=validateWorkflow(definition);signal.throwIfAborted();if(needsConsent(w)&&!consent)throw Error('consent');if(!inputCompatible(file,w))throw Error('format')
 const verifyClean=async(f:File)=>{await (await import('./image-tools')).inspectImage(f,signal);const p=await import('./privacy-engine'),bytes=new Uint8Array(await f.arrayBuffer()),m=p.scanMetadata(bytes);if(m.format==='png')p.verifyCleanPng(bytes);if(m.status!=='read'||m.exif||m.iptc||m.xmp||m.gps!=='not-found')throw Error('metadata verification')}
 let current:BatchResult={file},target:number|undefined,clean=false,partial=false
 for(const [index,step] of w.steps.entries()){
 const start=performance.now();stepEvent({index,kind:step.kind,status:'processing'})
 try{
 signal.throwIfAborted()
 if(step.kind==='image')current=await processBatchFile(current.file,{...defaultBatch('batch-resize'),mime:step.mime,quality:step.quality,resize:{mode:'dimensions',width:step.width,height:step.height,keepRatio:true},fit:step.fit,background:step.background},signal)
 else if(step.kind==='target'){target=Math.min(target??step.bytes,step.bytes);current=await processBatchFile(current.file,{...defaultBatch('batch-target'),mime:step.mime,quality:step.quality,target:step.bytes,allowResize:step.allowResize,keepSmall:false},signal)}
 else if(step.kind==='clean'){current=await processBatchFile(current.file,defaultBatch('batch-clean'),signal);clean=true}
 else if(step.kind==='verify-clean'){if(index!==w.steps.length-1)await verifyClean(current.file);clean=true}
 else if(step.kind==='watermark')current=await processBatchFile(current.file,{...defaultBatch('batch-watermark'),watermark:step.text,color:step.color,opacity:step.opacity},signal)
 else if(step.kind==='pdf-clean')current=await processBatchFile(current.file,{...defaultBatch('batch-pdf-clean'),pdfConsent:consent},signal)
 else if(step.kind==='pdf-create'){const p=await import('./pdf-engine');current={file:await p.imagesToPdf([{file:current.file,rotation:0}],{size:'A4',orientation:'auto',margin:20,quality:.8},signal)}}
 else if(step.kind==='text'){
 if(isPdf(current.file)&&step.ocrScans){
 const pdf=await import('./pdf-engine'),source=await pdf.inspectPdf(current.file,signal);if(source.count>20)throw Error('pdf-ocr-page-limit')
 const refs=pdf.pageRefs(source),pages=await pdf.extractPdfText(refs,signal),parts:string[]=[]
 for(let i=0;i<pages.length;i++){signal.throwIfAborted();let text=pages[i];if(!text.trim()){const render=await pdf.renderRef(refs[i],150,'image/png',1,signal);text=await (await processBatchFile(render.file,{...defaultBatch('batch-ocr'),language:step.language},signal)).file.text()}parts.push('--- Page '+(i+1)+' ---\n'+text)}
 current={file:new File([parts.join('\n\n')],'text.txt',{type:'text/plain'})}
 }else{current=await processBatchFile(current.file,{...defaultBatch(isPdf(current.file)?'batch-pdf-text':'batch-ocr'),language:step.language},signal);partial=current.note==='some-pages-no-text'}
 }
 else if(step.kind==='tidy-text'){const raw=await current.file.text(),text=raw.replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim();current={file:new File([step.join?text.replace(/\n+/g,' '):text],'text.txt',{type:'text/plain'})}}
 signal.throwIfAborted();if(current.file.size>batchLimits.output)throw Error('output-limit')
 if(index===w.steps.length-1){if(target!==undefined&&current.file.size>target)throw Error('target-unmet')
 if(clean)await verifyClean(current.file)}
 stepEvent({index,kind:step.kind,status:'done',ms:performance.now()-start})
 }catch(e){stepEvent({index,kind:step.kind,status:signal.aborted?'cancelled':'failed',ms:performance.now()-start});throw e}
 }
 return {...current,note:partial?'some-pages-no-text':clean?'verified-exif-iptc-xmp':current.note}
}
export async function runWorkflow(rows:BatchRow[],w:Workflow,signal:AbortSignal,consent:boolean,update:(r:BatchRow[])=>void,events:(event:StepEvent)=>void){
 const valid=validateWorkflow(w);if(needsConsent(valid)&&!consent)throw Error('consent');if(rows.filter(r=>isPdf(r.source)).length>batchLimits.pdfFiles)throw Error('pdf-limit')
 let activeId=''
 return runBatch(rows,{...defaultBatch('batch-rename'),...valid.naming},signal,r=>{activeId=r.find(x=>x.status==='processing')?.id??'';update(r)},(file,_o,s)=>executeWorkflow(file,valid,s,consent,event=>events({...event,id:activeId})))
}
