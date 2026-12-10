import {eachPdfPage,renderPage,pageRefs,type PdfSource} from '../pdf-engine'
import {ocr,ocrReady,prepareOcr,type OcrLanguage} from '../ocr'
import {analyzeColumns,questionStarts,questionRegions,columnKeys,sharedStems,groupPdfRegions,type PositionedText,type SharedStem} from './pdfLayout'
import {answerKeyHeadingLine,isKeyPage,pageTest,testId,extractKeys,matchKeys,type KeyCandidate,type KeyMatch} from './answerKey'
import type {QuestionDraft,Region,Letter} from './types'
import {educationLimits} from '../education'

export type AnalysisPage={page:number;text:string;regions:Region[];shared?:SharedStem[];keyCandidates?:KeyCandidate[];isAnswerKey:boolean;method:'pdf'|'ocr'|'none';issue?:'text-limit'|'ocr-failed'|'invalid-region'}
export type Detection={pages:AnalysisPage[];questions:QuestionDraft[];keys:KeyCandidate[]}
export const letters=['A','B','C','D','E'] as const

export function normalizeRegion(r:Region):Region{
 const x=Math.max(0,Math.min(1,r.x)),y=Math.max(0,Math.min(1,r.y)),w=Math.max(0,Math.min(1-x,r.w)),h=Math.max(0,Math.min(1-y,r.h))
 if(![x,y,w,h].every(Number.isFinite)||w<.005||h<.005)throw Error('region')
 return {...r,x,y,w,h}
}
export function rowsText(items:PositionedText[]){
 const rows:{y:number;items:PositionedText[]}[]=[]
 for(const item of items){let row=rows.find(r=>Math.abs(r.y-item.y)<.004);if(!row){row={y:item.y,items:[]};rows.push(row)}row.items.push(item)}
 return rows.sort((a,b)=>a.y-b.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.text).join(' ')).join('\n')
}
export function analyzePage(page:number,items:PositionedText[],text:string,carried:string|undefined,method:AnalysisPage['method']):{page:AnalysisPage;scope?:string}{
 const columns=analyzeColumns(items),isAnswerKey=isKeyPage(text)
 const keyHeading=items.find(i=>answerKeyHeadingLine(i.text)>=0)
 const keyY=!isAnswerKey?keyHeading?.y:undefined
 const starts=questionStarts(items,columns).filter(s=>keyY===undefined||s.y<keyY-.005)
 let scope=carried
 if(!isAnswerKey){
  const top=items.filter(i=>i.y<.18)
  scope=top.filter(i=>!i.text.includes('/')).map(i=>testId(i.text)).find(t=>t?.startsWith('subject-'))||top.map(i=>testId(i.text)).find(Boolean)||pageTest(text)||(starts.some(s=>s.number===1)?undefined:carried)
 }
 const questionItems=keyY===undefined?items:items.filter(i=>i.y<keyY)
 const regions=isAnswerKey?[]:questionRegions(questionItems,starts,columns,page,scope,method==='ocr'?'ocr':'pdf')
 const shared=sharedStems(questionItems,starts,regions)
 // Only explicit key pages/sections may supply positional keys. Never harvest answer options.
 const keys=isAnswerKey||keyY!==undefined?columnKeys(keyY===undefined?items:items.filter(i=>i.y>=keyY),page+1):[]
 return {page:{page,text,regions,shared,keyCandidates:keys,isAnswerKey,method},scope}
}
export async function detectPdf(source:PdfSource,signal:AbortSignal,progress:(done:number,total:number,message:string)=>void,language:OcrLanguage,ocrScans:boolean,onlyPage?:number,forceOcr=false):Promise<Detection>{
 let scope:string|undefined
 const refs=pageRefs(source).filter(r=>onlyPage===undefined||r.index===onlyPage)
 const pages=await eachPdfPage(refs,signal,async(page,ref,index)=>{
  progress(index,refs.length,'pdf')
  const v=page.getViewport({scale:1})
  const content=await page.getTextContent()
  if(content.items.length>6000&&!forceOcr){progress(index+1,refs.length,'none');return {page:ref.index,text:'',regions:[],isAnswerKey:false,method:'none' as const,issue:'text-limit' as const}}
  signal.throwIfAborted()
  let items:PositionedText[]=(forceOcr?[]:content.items).flatMap(i=>{
   if(!('str'in i)||!i.str.trim())return []
   const [x,y]=v.convertToViewportPoint(i.transform[4],i.transform[5])
   return [{text:i.str.trim(),x:x/v.width,y:y/v.height,w:Math.abs(i.width/v.width),h:Math.abs(i.height/v.height)}]
  })
  let text=rowsText(items),method:AnalysisPage['method']=items.length?'pdf':'none'
  if((forceOcr||!items.length||!text.trim())&&ocrScans){
   progress(index,refs.length,'ocr')
   try{if(!await ocrReady())await prepareOcr(()=>{})
   signal.throwIfAborted()
   const dpi=Math.max(24,Math.min(180,72*Math.sqrt(4_000_000/(v.width*v.height)),72*4096/Math.max(v.width,v.height)))
   const rendered=await renderPage(page,0,dpi,'image/png',1,signal)
   const result=await ocr.recognize(rendered.file,language,()=>{},signal,undefined,'sparse')
   items=result.lines.flatMap(l=>l.box?[{text:l.text.trim(),x:l.box.x0/rendered.width,y:l.box.y0/rendered.height,w:(l.box.x1-l.box.x0)/rendered.width,h:(l.box.y1-l.box.y0)/rendered.height}]:[])
   text=rowsText(items)||result.text;method='ocr'
   if(items.length>6000){progress(index+1,refs.length,'none');return {page:ref.index,text:'',regions:[],isAnswerKey:false,method:'none' as const,issue:'text-limit' as const}}
   }catch(e){if(signal.aborted)throw e;progress(index+1,refs.length,'none');return {page:ref.index,text,regions:[],isAnswerKey:false,method,issue:'ocr-failed' as const}}
  }
  const analyzed=analyzePage(ref.index,items,text,scope,method)
  scope=analyzed.scope
  progress(index+1,refs.length,method)
  return analyzed.page
 })
 const groups=groupPdfRegions(pages)
 if(groups.length>educationLimits.questions)throw Error('question-limit')
 const questions=groups.flatMap((group,i)=>{
  const first=group[0]
  try{return [{id:crypto.randomUUID(),regions:group.map(normalizeRegion),sourceNumber:first.number??i+1,section:first.test??'Genel',sourceTest:first.test,choiceCount:first.choiceCount??5,answer:'' as const,reviewed:false}]}
  catch{const p=pages.find(p=>p.page===first.page);if(p)p.issue='invalid-region';return []}
 })
 // extractKeys expects document-indexed pages; sparse page runs still retain original positional page IDs.
 const indexed=Array.from({length:source.count},(_,i)=>pages.find(p=>p.page===i)??{text:'',regions:[]})
 const keys=extractKeys(indexed)
 return {pages,questions,keys}
}
export function suggestions(questions:QuestionDraft[],keys:KeyCandidate[]):Record<string,KeyMatch>{
 return matchKeys(questions.map(q=>({id:q.id,number:q.sourceNumber,test:q.sourceTest,page:q.regions[0]?.page,y:q.regions[0]?.y})),keys)
}
export function answerAllowed(answer:string,count:4|5):answer is Letter{return letters.slice(0,count).some(a=>a===answer)}
