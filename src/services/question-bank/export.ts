import {educationLimits,exportMaterial,prepareQuestion,type Material,type Question} from '../education'
import {eachPdfPage,pageRefs,renderPage,type PdfSource} from '../pdf-engine'
import {normalizeRegion,letters,answerAllowed} from './detection'
import type {QuestionDraft,Region} from './types'

export const maxParts=8
export function validateDraft(q:QuestionDraft,count:number){
 if(!q.reviewed||!answerAllowed(q.answer,q.choiceCount)||!q.section.trim()||q.section.length>150||!Number.isSafeInteger(q.sourceNumber)||q.sourceNumber<1||q.sourceNumber>9999||!q.regions.length||q.regions.length>maxParts)throw Error('review')
 for(const region of q.regions){
  if(!Number.isInteger(region.page)||region.page<0||region.page>=count)throw Error('region')
  normalizeRegion(region)
 }
}
export async function cropBankRegion(file:File,region:Region,signal:AbortSignal){
 const r=normalizeRegion(region)
 // Keep normalized rectangle bounds valid despite floating point multiplication.
 const x=r.x*100,y=r.y*100
 return prepareQuestion(file,{x,y,width:Math.min(100-x,r.w*100),height:Math.min(100-y,r.h*100)},0,undefined,0,signal)
}
export async function exportQuestionBank(source:PdfSource,title:string,questions:QuestionDraft[],signal:AbortSignal,progress:(done:number,total:number)=>void,bankId=crypto.randomUUID()){
 if(!title.trim()||title.length>150||!questions.length||questions.length>educationLimits.questions)throw Error('material')
 questions.forEach(q=>validateDraft(q,source.count))
 const grouped=new Map<number,{q:QuestionDraft;region:Region;index:number}[]>()
 for(const q of questions)q.regions.forEach((region,index)=>{const list=grouped.get(region.page)??[];list.push({q,region,index});grouped.set(region.page,list)})
 const images=new Map<string,Awaited<ReturnType<typeof cropBankRegion>>[]>()
 let bytes=0,done=0
 const total=questions.reduce((n,q)=>n+q.regions.length,0)
 await eachPdfPage(pageRefs(source).filter(r=>grouped.has(r.index)),signal,async(page,ref)=>{
  const v=page.getViewport({scale:1})
  const dpi=Math.max(24,Math.min(180,72*Math.sqrt(12_000_000/(v.width*v.height)),72*8192/Math.max(v.width,v.height)))
  const image=await renderPage(page,0,dpi,'image/png',1,signal)
  for(const item of grouped.get(ref.index)??[]){
   signal.throwIfAborted()
   const result=await cropBankRegion(image.file,item.region,signal)
   bytes+=result.file.size;if(bytes>educationLimits.output)throw Error('output-limit')
   const list=images.get(item.q.id)??[];list[item.index]=result;images.set(item.q.id,list)
   progress(++done,total)
  }
 })
 const material:Material={id:bankId,title,questions:questions.map((q,index):Question=>{
  const parts=images.get(q.id);if(!parts||parts.length!==q.regions.length||parts.some(p=>!p))throw Error('region')
  return {id:q.id,number:index+1,sourceNumber:q.sourceNumber,sourceTest:q.sourceTest,section:q.section,answer:q.answer,labels:[...letters.slice(0,q.choiceCount)],objective:'',solution:'',image:parts[0].file,parts:parts.slice(1).map(p=>p.file),width:parts[0].width,height:parts[0].height,source:source.file.name,sourcePage:q.regions[0].page+1,text:''}
 })}
 return exportMaterial(material,signal)
}

export async function renderBankPage(source:PdfSource,index:number,signal:AbortSignal){
 if(index<0||index>=source.count)throw Error('region')
 const [result]=await eachPdfPage(pageRefs(source).filter(r=>r.index===index),signal,async page=>{
  const v=page.getViewport({scale:1})
  const dpi=Math.max(24,Math.min(180,72*Math.sqrt(12_000_000/(v.width*v.height)),72*8192/Math.max(v.width,v.height)))
  return renderPage(page,0,dpi,'image/png',1,signal)
 })
 return result
}
