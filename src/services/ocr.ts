import manifest from './ocr-manifest.json'
import type { Worker } from 'tesseract.js'
import type { OcrResult } from './parser'
export type OcrLanguage = 'tur+eng'|'tur'|'eng'
export interface OcrProvider {
  recognize(image:Blob, language:OcrLanguage, progress:(value:number)=>void, signal:AbortSignal, phase?:(phase:'preparing'|'reading',progress?:number)=>void,layout?:'block'|'sparse'|'document'):Promise<OcrResult>
}
const root=() => new URL(import.meta.env.BASE_URL+'ocr/',location.origin).href
const names=Object.keys(manifest) as (keyof typeof manifest)[]
const cacheName='kartvizit-ocr-v1'
async function validResource(response:Response|undefined,name:keyof typeof manifest){
  if(!response?.ok)return false
  try{const digest=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());return manifest[name].includes(Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join(''))}catch{return false}
}
export async function ocrReady() {
  if (!('caches' in globalThis) || !navigator.serviceWorker?.controller) return false
  const cache=await caches.open(cacheName)
  return (await Promise.all(names.map(async name=>validResource(await cache.match(root()+name),name)))).every(Boolean)
}
let preparation:Promise<void>|undefined
export function prepareOcr(progress:(done:number,total:number)=>void) {
  if(preparation)return preparation
  preparation=prepareResources(progress).finally(()=>{preparation=undefined})
  return preparation
}
async function prepareResources(progress:(done:number,total:number)=>void) {
  if (!('caches' in globalThis)) throw new Error('Cache Storage unavailable')
  const cache=await caches.open(cacheName)
  for (const [index,name] of names.entries()) {
    const cached=await cache.match(root()+name)
    if(!await validResource(cached,name)){
      await cache.delete(root()+name)
      const response=await fetch(root()+name,{cache:'reload'})
      if(!await validResource(response.clone(),name))throw new Error('Invalid OCR resource')
      await cache.put(root()+name,response)
    }
    progress(index+1,names.length)
  }
  window.dispatchEvent(new Event('ocr-resources-ready'))
}
let worker:Worker|undefined
let currentLanguage:OcrLanguage|undefined
let onProgress:(value:number)=>void=()=>{}
// A canceled scan may still be unwinding when the user starts another scan.
let recognitionQueue:Promise<unknown>=Promise.resolve()
export const ocr:OcrProvider={
  recognize(image,language,progress,signal,phase,layout='block') {
    const task=recognitionQueue.then(()=>recognizeSerial(image,language,progress,signal,phase,layout))
    recognitionQueue=task.catch(()=>{})
    return task
  },
}
const recognizeSerial:OcrProvider['recognize']=async(image,language,progress,signal,phase,layout='block')=>{
    phase?.('preparing')
    signal.throwIfAborted()
    const {createWorker,PSM}=await import('tesseract.js')
    signal.throwIfAborted()
    onProgress=progress
    if (worker && language!==currentLanguage) {
      await worker.terminate()
      worker=undefined
    }
    let pending:Promise<Worker>|undefined
    let initializationError:(reason:unknown)=>void=()=>{}
    if (!worker) {
      currentLanguage=language
      const failure=new Promise<never>((_,reject)=>{initializationError=reject})
      const start=createWorker(language.split('+'),1,{
        workerPath:root()+'worker.min.js',corePath:root().replace(/\/$/,''),langPath:root().replace(/\/$/,''),
        workerBlobURL:false,
        logger:m=>{if(m.status==='recognizing text')onProgress(m.progress)},
        errorHandler:reason=>initializationError(reason),
      })
      pending=Promise.race([start,failure])
      void pending.catch(()=>{void start.then(w=>w.terminate(),()=>{})})
    }
    let rejectAbort:(reason:unknown)=>void=()=>{}
    const aborted=new Promise<never>((_,reject)=>{rejectAbort=reject})
    const stop=(reason:unknown)=>{
      rejectAbort(reason)
      const stopped=worker
      worker=undefined
      if (stopped) void stopped.terminate()
      else void pending?.then(w=>w.terminate(),()=>{})
    }
    const cancel=()=>stop(signal.reason)
    const timeout=setTimeout(()=>stop(new Error('OCR timed out')),90_000)
    signal.addEventListener('abort',cancel,{once:true})
    if(signal.aborted) cancel()
    try {
      if(pending) worker=await Promise.race([pending,aborted])
      if(!worker)throw new Error('Worker not running')
      await Promise.race([worker.setParameters({tessedit_pageseg_mode:layout==='document'?PSM.AUTO:layout==='sparse'?PSM.SPARSE_TEXT:PSM.SINGLE_BLOCK}),aborted])
      phase?.('reading')
      const {data}=await Promise.race([worker.recognize(image,undefined,{text:true,blocks:true}),aborted])
      return {text:data.text,confidence:data.confidence,lines:(data.blocks??[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.map(l=>({
        text:l.text, confidence:l.confidence, height:l.bbox.y1-l.bbox.y0, box:{x0:l.bbox.x0,y0:l.bbox.y0,x1:l.bbox.x1,y1:l.bbox.y1},
      }))))}
    } catch (error) {
      if (!signal.aborted) {
        await worker?.terminate()
        worker=undefined
      }
      throw error
    } finally {
      clearTimeout(timeout)
      signal.removeEventListener('abort',cancel)
      onProgress=()=>{}
    }
}
