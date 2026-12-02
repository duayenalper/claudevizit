import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, ScanLine, RotateCw, Trash2, X } from 'lucide-react'
import { type Translate, type Settings } from '../i18n'
import {CardCorners} from './CardCorners'
import {fullQuad,validQuad,type Quad} from '../services/card-geometry'
import type {ImageProfile} from '../services/image-profiles'
import { checkImage,noCrop,png,processImage,suggestCard,type Crop } from '../services/images'
import { recordMetric,detectedCount,type ScanMetric } from '../services/scan-metrics'
import { newCard } from '../services/card-contract'
import { ocr,ocrReady,prepareOcr } from '../services/ocr'
import { BusinessCardParser,type OcrResult } from '../services/parser'
import type { Card } from '../services/cards'

export interface ScanPreview {url:string;rotation:number;crop:Crop;correctedUrl?:string}
interface Side extends ScanPreview {file:File;threshold:boolean;profile:ImageProfile;layout?:'block'|'sparse';quad?:Quad;suggestion?:Quad;detecting?:boolean;detected?:boolean;geometryMs?:number}
interface Item {id:string;sides:Side[];result?:Card;error?:string;metricId?:string}
const newSide=(file:File):Side=>({file,rotation:0,crop:{...noCrop},threshold:false,profile:'auto',url:URL.createObjectURL(file)})
export function Scanner({t,settings,onReview,saved,incomingFiles,onIncomingConsumed,visible=true}:{visible?:boolean;onIncomingConsumed?:()=>void;incomingFiles?:File[];t:Translate;settings:Settings;onReview:(card:Card,id:string,previews:ScanPreview[],metricId?:string)=>void;saved:string[]}) {
  const [items,setItems]=useState<Item[]>([])
  const [error,setError]=useState('')
  const [detecting,setDetecting]=useState(false)
  const detectionQueue=useRef<Promise<void>>(Promise.resolve())
  const [active,setActive]=useState<number|null>(null)
  const [total,setTotal]=useState(0)
  const [drag,setDrag]=useState(false)
  const [percent,setPercent]=useState<number>()
  const [stage,setStage]=useState<'image'|'resources'|'initialization'|'recognition'|'parse'>('image')
  const cancel=useRef<AbortController|null>(null)
  const urls=useRef(new Set<string>())
  const gallery=useRef<HTMLInputElement>(null)
  const camera=useRef<HTMLInputElement>(null)
  useEffect(()=>{const allocated=urls.current;return()=>{cancel.current?.abort();allocated.forEach(URL.revokeObjectURL);allocated.clear()}},[])
  useEffect(()=>{if(!visible)cancel.current?.abort()},[visible])
  function patchSide(url:string,patch:Partial<Side>){setItems(old=>old.map(item=>({...item,sides:item.sides.map(side=>side.url===url?{...side,...patch}:side)})))}
  function propose(side:Side){
    patchSide(side.url,{detecting:true})
    detectionQueue.current=detectionQueue.current.then(async()=>{
      if(!urls.current.has(side.url))return
      setDetecting(true);const start=performance.now()
      try{const q=await suggestCard(side.file);if(urls.current.has(side.url))patchSide(side.url,{suggestion:q,detected:true,geometryMs:performance.now()-start})}
      catch{if(urls.current.has(side.url))patchSide(side.url,{detected:true,suggestion:undefined})}
      finally{if(urls.current.has(side.url))patchSide(side.url,{detecting:false});setDetecting(false)}
    })
  }
  async function applyQuad(item:Item,index:number,q:Quad){
    if(!validQuad(q)||cancel.current||detecting)return
    const side=item.sides[index];setDetecting(true)
    try{const image=await processImage(side.file,0,noCrop,false,false,{quad:q});let blob:Blob;try{blob=await png(image)}finally{image.width=image.height=0};if(!urls.current.has(side.url))return
      const url=URL.createObjectURL(blob);urls.current.add(url)
      if(side.correctedUrl){URL.revokeObjectURL(side.correctedUrl);urls.current.delete(side.correctedUrl)}
      edit(item.id,index,{quad:q,suggestion:undefined,crop:{...noCrop},correctedUrl:url})
    }catch{setError(t('Köşeler düzeltilemedi; özgün görsel korundu.','Corners could not be corrected; original preserved.'))}finally{setDetecting(false)}
  }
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
    for(const side of sides)propose(side)
  }
  const incomingHandled=useRef(false)
  useEffect(()=>{if(incomingFiles&&!incomingHandled.current){incomingHandled.current=true;add(incomingFiles);onIncomingConsumed?.()}},[incomingFiles])
  function edit(id:string,index:number,patch:Partial<Side>) {
    setItems(old=>old.map(item=>item.id===id?{...item,result:undefined,error:undefined,sides:item.sides.map((side,i)=>i===index?{...side,...patch}:side)}:item))
  }
  function remove(item:Item,index?:number) {
    const removed=index===undefined?item.sides:[item.sides[index]]
    removed.forEach(side=>{for(const url of [side.url,side.correctedUrl])if(url){URL.revokeObjectURL(url);urls.current.delete(url)}})
    setItems(old=>index===undefined?old.filter(x=>x.id!==item.id):old.map(x=>x.id===item.id?{...x,sides:x.sides.filter((_,i)=>i!==index),result:undefined}:x))
  }
  async function run(only?:string) {
    if(!visible||cancel.current||detecting||items.some(item=>item.sides.some(s=>s.detecting)))return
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
        let prepareMs=0,ocrMs=0,imageMs=0
        metric.profile=item.sides.map(s=>s.profile).join('+');metric.autoCrop=item.sides.some(s=>!!s.quad);metric.geometryMs=item.sides.reduce((n,s)=>n+(s.geometryMs??0),0)
        const photos:string[]=[]
        for(const [sideIndex,side] of item.sides.entries()){
          category='image';setStage('image');setPercent(undefined)
          controller.signal.throwIfAborted()
          const imageStart=performance.now()
          const image=await processImage(side.file,side.rotation,side.crop,side.threshold,true,{quad:side.quad,profile:side.profile})
          let blob:Blob
          try{blob=await png(image)}finally{image.width=image.height=0}
          imageMs+=performance.now()-imageStart
          category='resources';setStage('resources')
          const prepStart=performance.now()
          if(!resourcesPrepared){if(!await ocrReady()){if(!navigator.onLine)throw new Error('offline');if('caches' in globalThis)await prepareOcr(()=>{})}resourcesPrepared=true}
          controller.signal.throwIfAborted()
          category='initialization';setStage('initialization')
          let reading=performance.now()
          results.push(await ocr.recognize(blob,settings.ocr,p=>setPercent(Math.round((sideIndex+p)*100/item.sides.length)),controller.signal,phase=>{if(phase==='reading'){reading=performance.now();prepareMs+=reading-prepStart;category='recognition';setStage('recognition')}},side.layout))
          ocrMs+=performance.now()-reading
          if(settings.photos){
            const photo=await processImage(side.file,side.rotation,side.crop,false,false,{quad:side.quad})
            try{photos.push(photo.toDataURL('image/jpeg',.76))}finally{photo.width=photo.height=0}
          }
        }
        controller.signal.throwIfAborted()
        setStage('parse');setPercent(undefined);const parseStart=performance.now()
        const result=new BusinessCardParser().parse({text:results.map(r=>r.text).join('\n\n'),confidence:Math.min(...results.map(r=>r.confidence)),lines:results.flatMap(r=>r.lines)})
        controller.signal.throwIfAborted()
        if(photos.length)result.photos=photos
        metric.imageMs=imageMs;metric.parseMs=performance.now()-parseStart;metric.prepareMs=prepareMs;metric.ocrMs=ocrMs;metric.result='completed';metric.confidence=result.ocrConfidence??undefined;metric.lowConfidence=Object.values(result.fieldConfidence).filter(v=>v<80).length;metric.detected=detectedCount(result);metric.review=result.needsReview;metric.saved=false
        setItems(old=>old.map(value=>value.id===item.id?{...value,result,error:undefined,metricId:metric.id}:value))
        if(pending.length===1 && !controller.signal.aborted)onReview(result,item.id,item.sides,metric.id)
      }catch(error){
        if(!controller.signal.aborted){resourcesPrepared=false;setItems(old=>old.map(value=>value.id===item.id?{...value,error:error instanceof Error&&error.message==='heic-unavailable'?'heic':category}:value))}
        metric.result=controller.signal.aborted?'cancelled':'failed';if(!controller.signal.aborted)metric.error=category
      }finally{metric.totalMs=performance.now()-start;recordMetric(metric)}
    }
    if(controller.signal.aborted)setError(t('Tarama iptal edildi.','Scan canceled.'))
    cancel.current=null
    setActive(null)
  }
  const pendingDetection=detecting||items.some(item=>item.sides.some(s=>s.detecting))
  const canScan=active===null&&items.some(item=>!item.result&&!saved.includes(item.id))
  return <section className="screen-flow scanner" aria-label={t('Cihazda tarama','On-device scanning')}>
    <input ref={gallery} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label={t('Kartvizit görselleri','Card images')} hidden onChange={e=>{add(e.target.files);e.target.value=''}}/>
    <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={e=>{add(e.target.files);e.target.value=''}}/>
    <div className={'dropzone '+(drag?'drag':'')} data-filled={items.length>0} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setDrag(false)}} onDrop={e=>{e.preventDefault();setDrag(false);add(e.dataTransfer.files)}}>
      <div className="icon-tile"><ScanLine/></div>
      <div className="dropzone-copy"><h2>{items.length?t('Fotoğraf ekle','Add a photo'):t('Kartvizit fotoğrafı ekleyin','Add a business card photo')}</h2>
      <p>{t('Dosyaları buraya bırakabilir ya da kamera ve galeriyi kullanabilirsiniz.','Drop files here or use your camera or gallery.')}</p></div>
      <div className="actions"><button className={items.length?'':'primary'} disabled={active!==null} onClick={()=>camera.current?.click()}><Camera/>{t('Kamera','Camera')}</button><button disabled={active!==null} onClick={()=>gallery.current?.click()}><ImagePlus/>{t('Galeriden seç','Choose photos')}</button><button disabled={active!==null} onClick={()=>void import('../services/demo-file').then(m=>m.demoImage('card')).then(f=>add([f])).catch(()=>setError(t('Örnek oluşturulamadı.','Could not create sample.')))}>{t('Örnek kartvizit kullan','Use sample card')}</button></div>
    </div>
    {error&&<p role="alert" className="notice">{error}</p>}
    {active!==null&&<div className="panel scan-progress"><div className="section-heading"><div role="status">{({image:t('Görsel hazırlanıyor','Preparing image'),resources:t('OCR kaynakları hazırlanıyor','Preparing OCR resources'),initialization:t('OCR motoru hazırlanıyor','Initializing OCR'),recognition:t('Kartvizit okunuyor','Reading card'),parse:t('İletişim bilgileri ayrıştırılıyor','Parsing contact fields')})[stage]} {active}/{total} {percent!==undefined?' · '+percent+'%':''}</div><button onClick={()=>cancel.current?.abort()}><X/>{t('İptal','Cancel')}</button></div><progress aria-label={t('Tarama ilerlemesi','Scan progress')} max="100" value={percent}/></div>}
    {items.length>0&&<div className="section-heading scan-queue"><h2>{t('Taranacak kartlar','Scan queue')} <span className="count-chip">{items.length}</span></h2>{canScan&&<button className="primary" disabled={pendingDetection} onClick={()=>void run()}><ScanLine/>{t('Taramayı başlat','Start scan')}</button>}</div>}
    {items.map((item,index)=><article className="panel scanner-item" key={item.id}>
      <div className="section-heading"><h3>{t('Kartvizit','Card')} {index+1}</h3><div className="actions">{saved.includes(item.id)&&<span className="chip success-chip">{t('Kaydedildi','Saved')}</span>}<button className="icon-button" aria-label={t('Görseli kaldır','Remove image')} disabled={active!==null||detecting} onClick={()=>remove(item)}><Trash2/></button></div></div>
      {item.error&&<p className="notice" role="alert">{item.error==='heic'?t('Bu tarayıcı HEIC/HEIF görselini açamadı. JPEG veya PNG seçin.','This browser could not decode HEIC/HEIF. Choose JPEG or PNG.'):item.error==='image'?t('Görsel açılamadı. Başka bir fotoğraf deneyin.','Image could not be opened. Try another photo.'):item.error==='resources'?t('OCR kaynakları kullanılamıyor. Bağlantınızı kontrol edip tekrar deneyin.','OCR resources unavailable. Check your connection and retry.'):item.error==='initialization'?t('OCR motoru başlatılamadı. Yeniden deneyin.','OCR could not initialize. Retry.'):t('OCR işlemi başarısız. Yeniden deneyin veya manuel girin.','OCR failed. Retry or enter manually.')}</p>}
      <div className="side-grid">{item.sides.map((side,i)=><div className="scan-side" key={side.url}>
        <h4>{i?t('Arka yüz','Back side'):t('Ön yüz','Front side')}</h4>
        <div className="preview-image"><img src={side.correctedUrl??side.url} alt={i?t('Arka yüz','Back side'):t('Ön yüz','Front side')} style={{transform:'rotate('+side.rotation+'deg)',clipPath:`inset(${side.crop.top}% ${side.crop.right}% ${side.crop.bottom}% ${side.crop.left}%)`}}/></div>
        <details><summary>{t('Görüntüyü düzelt','Adjust image')}</summary><div className="actions"><button disabled={active!==null||detecting} onClick={()=>edit(item.id,i,{rotation:(side.rotation+90)%360})}><RotateCw/>{t('Döndür','Rotate')}</button>{i>0&&<button disabled={active!==null||detecting} onClick={()=>remove(item,i)}>{t('Arka yüzü kaldır','Remove back')}</button>}</div>
        <div className="actions"><button disabled={active!==null||detecting||side.detecting} onClick={()=>propose(side)}>{t('Otomatik kırp','Automatic crop')}</button><button disabled={active!==null||detecting} onClick={()=>patchSide(side.url,{suggestion:side.quad??fullQuad(),detected:true})}>{t('Köşeleri düzenle','Edit corners')}</button>{side.quad&&<button disabled={active!==null||detecting} onClick={()=>{if(side.correctedUrl){URL.revokeObjectURL(side.correctedUrl);urls.current.delete(side.correctedUrl)}edit(item.id,i,{quad:undefined,suggestion:undefined,correctedUrl:undefined,crop:{...noCrop},rotation:0})}}>{t('Orijinale dön','Restore original')}</button>}</div>
        {side.detecting&&<p role="status">{t('Kartvizit alanı aranıyor…','Finding card boundaries…')}</p>}
        {side.detected&&!side.suggestion&&!side.quad&&!side.detecting&&<p>{t('Kartvizit sınırları otomatik belirlenemedi. Köşeleri manuel düzenleyin veya özgün görseli kullanın.','Card boundaries could not be detected. Edit corners manually or use the original.')}</p>}
        {side.suggestion&&active===null&&<div className="panel screen-flow"><CardCorners url={side.url} quad={side.suggestion} t={t} change={q=>patchSide(side.url,{suggestion:q})}/><div className="actions"><button disabled={detecting} onClick={()=>void applyQuad(item,i,side.suggestion!)}>{t('Öneriyi uygula','Apply suggestion')}</button><button onClick={()=>patchSide(side.url,{suggestion:undefined,detected:false})}>{t('Öneriyi reddet','Reject suggestion')}</button></div></div>}
        {side.correctedUrl&&<details><summary>{t('Özgün görseli karşılaştır','Compare original')}</summary><img src={side.url} alt={t('Özgün görsel','Original image')} style={{width:'100%'}}/></details>}
        <label>{t('Hazırlama profili','Preparation profile')}<select disabled={active!==null} value={side.profile} onChange={e=>edit(item.id,i,{profile:e.target.value as ImageProfile})}>{([['auto','Otomatik','Automatic'],['original','Orijinal','Original'],['contrast','Düşük kontrast','Low contrast'],['small','Küçük yazılar','Small text'],['dark','Koyu kartvizit','Dark card']] as const).map(([v,tr,en])=><option value={v} key={v}>{t(tr,en)}</option>)}</select></label>
        <details><summary>{t('Kırpma ve kontrast','Crop and contrast')}</summary><label>{t('OCR yerleşimi','OCR layout')}<select disabled={active!==null} value={side.layout??'block'} onChange={e=>edit(item.id,i,{layout:e.target.value as 'block'|'sparse'})}><option value="block">{t('Tek blok','Single block')}</option><option value="sparse">{t('Dağınık / çok sütun','Sparse / multi-column')}</option></select></label>
          <div className="form-grid">{(['left','top','right','bottom'] as const).map((edge,k)=><label key={edge}>{[t('Sol','Left'),t('Üst','Top'),t('Sağ','Right'),t('Alt','Bottom')][k]} · {side.crop[edge]}%<input type="range" min="0" max="40" value={side.crop[edge]} disabled={active!==null||detecting} onChange={e=>{if(side.correctedUrl){URL.revokeObjectURL(side.correctedUrl);urls.current.delete(side.correctedUrl)}edit(item.id,i,{quad:undefined,correctedUrl:undefined,crop:{...side.crop,[edge]:+e.target.value}})}}/></label>)}</div>
          <label className="check"><input type="checkbox" checked={side.threshold} disabled={active!==null} onChange={e=>edit(item.id,i,{threshold:e.target.checked})}/>{t('Siyah beyaz eşikleme','Black and white threshold')}</label>
        </details></details>
      </div>)}</div>
      <div className="actions">
        {item.sides.length===1&&<label className="button file-button">{t('Arka yüz ekle','Add back side')}<input disabled={active!==null} type="file" accept="image/*,.heic,.heif" onChange={e=>{add(e.target.files,item.id);e.target.value=''}}/></label>}
        {item.result&&!saved.includes(item.id)&&<button disabled={active!==null} className="primary" onClick={()=>onReview(item.result!,item.id,item.sides,item.metricId)}>{t('Sonucu incele','Review result')}</button>}
        {item.error&&<button disabled={active!==null} onClick={()=>onReview(newCard(),item.id,item.sides)}>{t('Manuel gir','Enter manually')}</button>}
        {!saved.includes(item.id)&&(item.error||item.result)&&<button disabled={active!==null||detecting} onClick={()=>void run(item.id)}>{t('Yeniden tara','Scan again')}</button>}
      </div>
    </article>)}
  </section>
}
