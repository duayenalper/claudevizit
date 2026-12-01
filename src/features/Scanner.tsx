import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, ScanLine, RotateCw, Trash2, X } from 'lucide-react'
import { type Translate, type Settings } from '../i18n'
import { checkImage,noCrop,png,processImage,type Crop } from '../services/images'
import { recordMetric,detectedCount,type ScanMetric } from '../services/scan-metrics'
import { newCard } from '../services/card-contract'
import { ocr,ocrReady,prepareOcr } from '../services/ocr'
import { BusinessCardParser,type OcrResult } from '../services/parser'
import type { Card } from '../services/cards'

export interface ScanPreview {url:string;rotation:number;crop:Crop}
interface Side extends ScanPreview {file:File;threshold:boolean}
interface Item {id:string;sides:Side[];result?:Card;error?:string;metricId?:string}
const newSide=(file:File):Side=>({file,rotation:0,crop:{...noCrop},threshold:false,url:URL.createObjectURL(file)})
export function Scanner({t,settings,onReview,saved,incomingFiles,onIncomingConsumed}:{onIncomingConsumed?:()=>void;incomingFiles?:File[];t:Translate;settings:Settings;onReview:(card:Card,id:string,previews:ScanPreview[],metricId?:string)=>void;saved:string[]}) {
  const [items,setItems]=useState<Item[]>([])
  const [error,setError]=useState('')
  const [active,setActive]=useState<number|null>(null)
  const [total,setTotal]=useState(0)
  const [drag,setDrag]=useState(false)
  const [percent,setPercent]=useState<number>()
  const [stage,setStage]=useState<'image'|'resources'|'initialization'|'recognition'|'parse'>('image')
  const cancel=useRef<AbortController|null>(null)
  const urls=useRef(new Set<string>())
  const gallery=useRef<HTMLInputElement>(null)
  const camera=useRef<HTMLInputElement>(null)
  useEffect(()=>{const allocated=urls.current;return()=>{cancel.current?.abort();allocated.forEach(URL.revokeObjectURL)}},[])
  function add(files:FileList|File[]|null,back?:string) {
    if(!files?.length || cancel.current)return
    setError('')
    const sides:Side[]=[]
    for(const file of Array.from(files).slice(0,back?1:30)){
      try{checkImage(file);const side=newSide(file);urls.current.add(side.url);sides.push(side)}
      catch(error){setError(error instanceof Error&&error.message==='size'?t('Dosya boş veya 25 MB sınırını aşıyor.','File is empty or exceeds 25 MB.'):t('Desteklenmeyen biçim. JPEG, PNG, WebP veya cihazın okuyabildiği HEIC seçin.','Unsupported format. Choose JPEG, PNG, WebP or HEIC supported by your device.'))}
    }
    if(!sides.length)return
    setItems(old=>back?old.map(item=>item.id===back?{...item,sides:[item.sides[0],sides[0]],result:undefined}:item):[...old,...sides.map(side=>({id:crypto.randomUUID(),sides:[side]}))])
  }
  const incomingHandled=useRef(false)
  useEffect(()=>{if(incomingFiles&&!incomingHandled.current){incomingHandled.current=true;add(incomingFiles);onIncomingConsumed?.()}},[incomingFiles])
  function edit(id:string,index:number,patch:Partial<Side>) {
    setItems(old=>old.map(item=>item.id===id?{...item,result:undefined,error:undefined,sides:item.sides.map((side,i)=>i===index?{...side,...patch}:side)}:item))
  }
  function remove(item:Item,index?:number) {
    const removed=index===undefined?item.sides:[item.sides[index]]
    removed.forEach(side=>{URL.revokeObjectURL(side.url);urls.current.delete(side.url)})
    setItems(old=>index===undefined?old.filter(x=>x.id!==item.id):old.map(x=>x.id===item.id?{...x,sides:x.sides.filter((_,i)=>i!==index),result:undefined}:x))
  }
  async function run(only?:string) {
    if(cancel.current)return
    setError('')
    const controller=new AbortController()
    cancel.current=controller
    const pending=items.filter(item=>only?item.id===only:!item.result&&!saved.includes(item.id))
    setTotal(pending.length)
    let resourcesPrepared=false
    for(const [index,item] of pending.entries()){
      if(controller.signal.aborted)break
      setActive(index+1)
      setPercent(undefined)
      const startedAt=Date.now(), start=performance.now()
      const metric:ScanMetric={id:crypto.randomUUID(),engine:'tesseract',startedAt,totalMs:0,result:'failed'}
      let category:NonNullable<ScanMetric['error']>='image'
      try{
        const results:OcrResult[]=[]
        let prepareMs=0,ocrMs=0
        const photos:string[]=[]
        for(const [sideIndex,side] of item.sides.entries()){
          category='image';setStage('image');setPercent(undefined)
          controller.signal.throwIfAborted()
          const image=await processImage(side.file,side.rotation,side.crop,side.threshold,true)
          const blob=await png(image)
          image.width=0
          category='resources';setStage('resources')
          const prepStart=performance.now()
          if(!resourcesPrepared){if(!await ocrReady()){if(!navigator.onLine)throw new Error('offline');if('caches' in globalThis)await prepareOcr(()=>{})}resourcesPrepared=true}
          controller.signal.throwIfAborted()
          category='initialization';setStage('initialization')
          let reading=performance.now()
          results.push(await ocr.recognize(blob,settings.ocr,p=>setPercent(Math.round((sideIndex+p)*100/item.sides.length)),controller.signal,phase=>{if(phase==='reading'){reading=performance.now();prepareMs+=reading-prepStart;category='recognition';setStage('recognition')}}))
          ocrMs+=performance.now()-reading
          if(settings.photos){
            const photo=await processImage(side.file,side.rotation,side.crop,false,false)
            photos.push(photo.toDataURL('image/jpeg',.76))
            photo.width=0
          }
        }
        controller.signal.throwIfAborted()
        setStage('parse');setPercent(undefined);const parseStart=performance.now()
        const result=new BusinessCardParser().parse({text:results.map(r=>r.text).join('\n\n'),confidence:Math.min(...results.map(r=>r.confidence)),lines:results.flatMap(r=>r.lines)})
        controller.signal.throwIfAborted()
        if(photos.length)result.photos=photos
        metric.parseMs=performance.now()-parseStart;metric.prepareMs=prepareMs;metric.ocrMs=ocrMs;metric.result='completed';metric.confidence=result.ocrConfidence??undefined;metric.lowConfidence=Object.values(result.fieldConfidence).filter(v=>v<80).length;metric.detected=detectedCount(result);metric.review=result.needsReview;metric.saved=false
        setItems(old=>old.map(value=>value.id===item.id?{...value,result,error:undefined,metricId:metric.id}:value))
        if(pending.length===1 && !controller.signal.aborted)onReview(result,item.id,item.sides,metric.id)
      }catch{
        if(!controller.signal.aborted){resourcesPrepared=false;setItems(old=>old.map(value=>value.id===item.id?{...value,error:category}:value))}
        metric.result=controller.signal.aborted?'cancelled':'failed';if(!controller.signal.aborted)metric.error=category
      }finally{metric.totalMs=performance.now()-start;recordMetric(metric)}
    }
    if(controller.signal.aborted)setError(t('Tarama iptal edildi.','Scan canceled.'))
    cancel.current=null
    setActive(null)
  }
  const canScan=active===null&&items.some(item=>!item.result&&!saved.includes(item.id))
  return <section className="screen-flow scanner" aria-label={t('Cihazda tarama','On-device scanning')}>
    <input ref={gallery} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label={t('Kartvizit görselleri','Card images')} hidden onChange={e=>{add(e.target.files);e.target.value=''}}/>
    <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={e=>{add(e.target.files);e.target.value=''}}/>
    <div className={'dropzone '+(drag?'drag':'')} data-filled={items.length>0} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setDrag(false)}} onDrop={e=>{e.preventDefault();setDrag(false);add(e.dataTransfer.files)}}>
      <div className="icon-tile"><ScanLine/></div>
      <div className="dropzone-copy"><h2>{items.length?t('Fotoğraf ekle','Add a photo'):t('Kartvizit fotoğrafı ekleyin','Add a business card photo')}</h2>
      <p>{t('Dosyaları buraya bırakabilir ya da kamera ve galeriyi kullanabilirsiniz.','Drop files here or use your camera or gallery.')}</p></div>
      <div className="actions"><button className={items.length?'':'primary'} disabled={active!==null} onClick={()=>camera.current?.click()}><Camera/>{t('Kamera','Camera')}</button><button disabled={active!==null} onClick={()=>gallery.current?.click()}><ImagePlus/>{t('Galeriden seç','Choose photos')}</button></div>
    </div>
    {error&&<p role="alert" className="notice">{error}</p>}
    {active!==null&&<div className="panel scan-progress"><div className="section-heading"><div role="status">{({image:t('Görsel hazırlanıyor','Preparing image'),resources:t('OCR kaynakları hazırlanıyor','Preparing OCR resources'),initialization:t('OCR motoru hazırlanıyor','Initializing OCR'),recognition:t('Kartvizit okunuyor','Reading card'),parse:t('İletişim bilgileri ayrıştırılıyor','Parsing contact fields')})[stage]} {active}/{total} {percent!==undefined?' · '+percent+'%':''}</div><button onClick={()=>cancel.current?.abort()}><X/>{t('İptal','Cancel')}</button></div><progress aria-label={t('Tarama ilerlemesi','Scan progress')} max="100" value={percent}/></div>}
    {items.length>0&&<div className="section-heading scan-queue"><h2>{t('Taranacak kartlar','Scan queue')} <span className="count-chip">{items.length}</span></h2>{canScan&&<button className="primary" onClick={()=>void run()}><ScanLine/>{t('Taramayı başlat','Start scan')}</button>}</div>}
    {items.map((item,index)=><article className="panel scanner-item" key={item.id}>
      <div className="section-heading"><h3>{t('Kartvizit','Card')} {index+1}</h3><div className="actions">{saved.includes(item.id)&&<span className="chip success-chip">{t('Kaydedildi','Saved')}</span>}<button className="icon-button" aria-label={t('Görseli kaldır','Remove image')} disabled={active!==null} onClick={()=>remove(item)}><Trash2/></button></div></div>
      {item.error&&<p className="notice" role="alert">{item.error==='image'?t('Görsel açılamadı. Başka bir fotoğraf deneyin.','Image could not be opened. Try another photo.'):item.error==='resources'?t('OCR kaynakları kullanılamıyor. Bağlantınızı kontrol edip tekrar deneyin.','OCR resources unavailable. Check your connection and retry.'):item.error==='initialization'?t('OCR motoru başlatılamadı. Yeniden deneyin.','OCR could not initialize. Retry.'):t('OCR işlemi başarısız. Yeniden deneyin veya manuel girin.','OCR failed. Retry or enter manually.')}</p>}
      <div className="side-grid">{item.sides.map((side,i)=><div className="scan-side" key={side.url}>
        <h4>{i?t('Arka yüz','Back side'):t('Ön yüz','Front side')}</h4>
        <div className="preview-image"><img src={side.url} alt={i?t('Arka yüz','Back side'):t('Ön yüz','Front side')} style={{transform:'rotate('+side.rotation+'deg)',clipPath:`inset(${side.crop.top}% ${side.crop.right}% ${side.crop.bottom}% ${side.crop.left}%)`}}/></div>
        <div className="actions"><button disabled={active!==null} onClick={()=>edit(item.id,i,{rotation:(side.rotation+90)%360})}><RotateCw/>{t('Döndür','Rotate')}</button>{i>0&&<button disabled={active!==null} onClick={()=>remove(item,i)}>{t('Arka yüzü kaldır','Remove back')}</button>}</div>
        <details><summary>{t('Kırpma ve kontrast','Crop and contrast')}</summary>
          <div className="form-grid">{(['left','top','right','bottom'] as const).map((edge,k)=><label key={edge}>{[t('Sol','Left'),t('Üst','Top'),t('Sağ','Right'),t('Alt','Bottom')][k]} · {side.crop[edge]}%<input type="range" min="0" max="40" value={side.crop[edge]} disabled={active!==null} onChange={e=>edit(item.id,i,{crop:{...side.crop,[edge]:+e.target.value}})}/></label>)}</div>
          <label className="check"><input type="checkbox" checked={side.threshold} disabled={active!==null} onChange={e=>edit(item.id,i,{threshold:e.target.checked})}/>{t('Siyah beyaz eşikleme','Black and white threshold')}</label>
        </details>
      </div>)}</div>
      <div className="actions">
        {item.sides.length===1&&<label className="button file-button">{t('Arka yüz ekle','Add back side')}<input disabled={active!==null} type="file" accept="image/*,.heic,.heif" onChange={e=>{add(e.target.files,item.id);e.target.value=''}}/></label>}
        {item.result&&!saved.includes(item.id)&&<button disabled={active!==null} className="primary" onClick={()=>onReview(item.result!,item.id,item.sides,item.metricId)}>{t('Sonucu incele','Review result')}</button>}
        {item.error&&<button disabled={active!==null} onClick={()=>onReview(newCard(),item.id,item.sides)}>{t('Manuel gir','Enter manually')}</button>}
        {!saved.includes(item.id)&&(item.error||item.result)&&<button disabled={active!==null} onClick={()=>void run(item.id)}>{t('Yeniden tara','Scan again')}</button>}
      </div>
    </article>)}
  </section>
}
