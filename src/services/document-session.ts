import {fullQuad,grayscale,type Quad} from './card-geometry'
import {processImage,noCrop,png,suggestCard} from './images'
import {normalizePaperShadow} from './document-filter'
import {enhancePixels} from './image-profiles'
import {transformImage} from './image-tools'
export type DocumentFilter='original'|'auto'|'gray'|'bw'|'contrast'|'color'
export type DocumentPage={id:string;source:File;preview:File;quad:Quad;rotation:0|90|180|270;filter:DocumentFilter;processed?:File;width?:number;height?:number;raw:string;edited:string;status:'pending'|'ready'|'error'}
export type DocumentSession={id:string;pages:DocumentPage[]}
export const documentLimits={pages:20,bytes:80*1024*1024,preparedBytes:80*1024*1024}
export function canAppend(pages:DocumentPage[],file:File){return pages.length<documentLimits.pages&&pages.reduce((n,p)=>n+p.source.size,0)+file.size<=documentLimits.bytes}
export function movePage<T>(items:T[],index:number,delta:number){const next=[...items],to=index+delta;if(index>=0&&index<items.length&&to>=0&&to<items.length)[next[index],next[to]]=[next[to],next[index]];return next}
export const combinedText=(pages:DocumentPage[])=>pages.map(p=>p.edited).join('\n\n')
export type TextAction='spaces'|'blank'|'join'|'paragraph'|'trim'
export function editText(text:string,action:TextAction){
 switch(action){
 case 'spaces':return text.replace(/[^\S\r\n]+/g,' ')
 case 'blank':return text.replace(/\n(?:[ \t]*\n){2,}/g,'\n\n')
 case 'join':return text.split(/(\r?\n[ \t]*\r?\n)/).map((p,i)=>i%2?p:p.replace(/\r?\n/g,' ')).join('')
 case 'paragraph':return text.split(/\r?\n\s*\r?\n/).map(p=>p.replace(/\r?\n/g,' ').trim()).join('\n\n')
 case 'trim':return text.trim()
 }
}
export async function createPage(source:File,signal:AbortSignal):Promise<DocumentPage>{
 const preview=await transformImage(source,{mime:'image/jpeg',quality:.8,background:'#ffffff',rotation:0,resize:{mode:'long',value:700}},signal)
 const quad=await suggestCard(source);signal.throwIfAborted()
 return {id:crypto.randomUUID(),source,preview:preview.file,quad:quad??fullQuad(),rotation:0,filter:'original',raw:'',edited:'',status:'pending'}
}
export async function prepareDocument(page:DocumentPage,signal:AbortSignal){
 signal.throwIfAborted()
 // Shared P10 geometry and enhancement; source and preview remain immutable.
 const full=JSON.stringify(page.quad)===JSON.stringify(fullQuad())
 const canvas=await processImage(page.source,page.rotation,noCrop,false,true,{quad:full?undefined:page.quad,profile:page.filter==='contrast'?'contrast':'original'})
 try{
  signal.throwIfAborted()
  if(page.filter==='auto'){const ctx=canvas.getContext('2d')!,pixels=ctx.getImageData(0,0,canvas.width,canvas.height);if(!normalizePaperShadow(pixels.data,canvas.width,canvas.height))enhancePixels(pixels.data,canvas.width,canvas.height,'auto',false);ctx.putImageData(pixels,0,0)}
  if(page.filter==='gray'||page.filter==='bw'){
   const ctx=canvas.getContext('2d')!,pixels=ctx.getImageData(0,0,canvas.width,canvas.height),gray=grayscale(pixels.data)
   for(let i=0;i<gray.length;i++){const v=page.filter==='bw'?(gray[i]>155?255:0):gray[i];pixels.data[i*4]=pixels.data[i*4+1]=pixels.data[i*4+2]=v}
   ctx.putImageData(pixels,0,0)
  }
  const blob=await png(canvas);signal.throwIfAborted()
  return {processed:new File([blob],page.source.name.replace(/\.[^.]+$/,'')+'-document.png',{type:'image/png'}),width:canvas.width,height:canvas.height}
 }finally{canvas.width=canvas.height=0}
}
