import {zip,unzipSync,strToU8,strFromU8} from 'fflate'
import {imageFormat} from './image-decode'
import {inspectImage,transformImage,type ImageResult} from './image-tools'
import {safeName,batchLimits} from './batch-engine'
export const educationLimits={questions:100,sources:20,input:batchLimits.input,output:batchLimits.output}
export type Answer=''|'A'|'B'|'C'|'D'|'E'
export type Question={id:string;number:number;section:string;answer:Answer;objective:string;solution:string;image:File;width:number;height:number;source:string;sourcePage?:number;text:string;parts?:File[];labels?:('A'|'B'|'C'|'D'|'E')[];sourceNumber?:number;sourceTest?:string}
export type Material={id:string;title:string;questions:Question[]}
export type Crop={x:number;y:number;width:number;height:number}
export const fullCrop:Crop={x:0,y:0,width:100,height:100}
export function cropPixels(crop:Crop,width:number,height:number){
 const {x,y,width:w,height:h}=crop
 if(![x,y,w,h,width,height].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>100||y+h>100||width<1||height<1)throw Error('crop')
 const left=Math.floor(x*width/100),top=Math.floor(y*height/100),right=Math.min(width,Math.ceil((x+w)*width/100)),bottom=Math.min(height,Math.ceil((y+h)*height/100))
 if(right<=left||bottom<=top)throw Error('crop')
 return {x:left,y:top,width:right-left,height:bottom-top}
}
export function answerKey(text:string,questions:Question[]){
 const result=new Map<string,Answer>(),numbers=new Map<number,Question>()
 for(const q of questions){if(numbers.has(q.number))throw Error('duplicate-number');numbers.set(q.number,q)}
 const lines=text.trim().split(/[\n,;]+/).map(s=>s.trim()).filter(Boolean);if(!lines.length)throw Error('empty-key')
 for(const line of lines){const match=line.match(/^(\d+)\s*[-:.=]\s*([A-E])$/i);if(!match)throw Error('answer-format');const q=numbers.get(Number(match[1]));if(!q||result.has(q.id))throw Error('answer-reference');result.set(q.id,match[2].toUpperCase() as Answer)}
 return result
}
export function validateMaterial(m:Material){
 if(!m.title.trim()||m.title.length>150||!/^[a-z0-9-]{1,80}$/i.test(m.id)||!m.questions.length||m.questions.length>educationLimits.questions)throw Error('material')
 const ids=new Set<string>(),numbers=new Set<number>();let bytes=0
 for(const q of m.questions){
 if(!/^[a-z0-9-]{1,80}$/i.test(q.id)||ids.has(q.id)||!Number.isSafeInteger(q.number)||q.number<1||q.number>9999||numbers.has(q.number)||!['','A','B','C','D','E'].includes(q.answer)||!q.section.trim()||q.section.length>150||q.objective.length>200||q.solution.length>2000||q.sourcePage!==undefined&&(!Number.isSafeInteger(q.sourcePage)||q.sourcePage<1)||q.image.type!=='image/png'||!q.image.size||q.image.size>25*1024*1024)throw Error('question')
 if(q.solution){let u:URL;try{u=new URL(q.solution)}catch{throw Error('solution-url')}if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('solution-url')}
 const labels=q.labels??['A','B','C','D','E']
 if(![4,5].includes(labels.length)||labels.join('')!=='ABCDE'.slice(0,labels.length)||q.answer&&!labels.includes(q.answer)||q.sourceNumber!==undefined&&(!Number.isSafeInteger(q.sourceNumber)||q.sourceNumber<1||q.sourceNumber>9999)||q.sourceTest!==undefined&&(!q.sourceTest.trim()||q.sourceTest.length>150))throw Error('question')
 const images=[q.image,...q.parts??[]]
 if(images.length>8||images.some(f=>f.type!=='image/png'||!f.size||f.size>25*1024*1024))throw Error('question')
 ids.add(q.id);numbers.add(q.number);bytes+=images.reduce((n,f)=>n+f.size,0)
 }if(bytes>educationLimits.output)throw Error('output-limit')
}
export async function prepareQuestion(file:File,crop:Crop,maxEdge:number,target:number|undefined,rotation:0|90|180|270,signal:AbortSignal):Promise<ImageResult>{
 const info=await inspectImage(file,signal)
 const result=await transformImage(file,{mime:'image/png',quality:1,background:'#ffffff',rotation,crop:cropPixels(crop,info.width,info.height),resize:maxEdge?{mode:'long',value:maxEdge}:{mode:'original'},targetBytes:target,allowResize:target!==undefined},signal)
 if(target!==undefined&&result.file.size>target)throw Error('target-unmet')
 return result
}
// Exact Duayen PDF pack.ts v1 bank contract; no program or backup fields.
export async function exportMaterial(m:Material,signal:AbortSignal){
 validateMaterial(m);const entries:Record<string,Uint8Array>=Object.create(null)
 const questions=[]
 for(const q of m.questions){const paths:string[]=[]
  for(const [i,file] of [q.image,...q.parts??[]].entries()){signal.throwIfAborted();const bytes=new Uint8Array(await file.arrayBuffer());if(imageFormat(bytes)!=='png')throw Error('image-format');const path='images/'+q.id+'-'+i+'.png';entries[path]=bytes;paths.push(path)}
  questions.push({id:q.id,section:q.section,number:q.number,labels:q.labels??['A','B','C','D','E'],images:paths,sourceNumber:q.sourceNumber,sourceTest:q.sourceTest,answer:q.answer||undefined,objective:q.objective||undefined,solution:q.solution||undefined})}

 const manifest={version:1,id:m.id,title:m.title.trim(),questions};entries['manifest.json']=strToU8(JSON.stringify(manifest,null,2))
 signal.throwIfAborted()
 const bytes=await new Promise<Uint8Array>((resolve,reject)=>{const cancel=()=>{stop();reject(signal.reason)};const stop=zip(entries,{level:0},(err,out)=>{signal.removeEventListener('abort',cancel);if(err)reject(err);else resolve(out)});signal.addEventListener('abort',cancel,{once:true})})
 signal.throwIfAborted();if(bytes.length>educationLimits.output)throw Error('output-limit')
 const check=unzipSync(bytes);if(Object.keys(check).length!==Object.keys(entries).length||strFromU8(check['manifest.json'])!==strFromU8(entries['manifest.json']))throw Error('package-verification')
 for(const q of questions)for(const path of q.images){const data=check[path],source=entries[path];if(!data||data.length!==source.length||data.some((v,i)=>v!==source[i]))throw Error('package-verification')}
 return new File([new Uint8Array(bytes)],safeName(m.title)+'.zip',{type:'application/zip'})
}
