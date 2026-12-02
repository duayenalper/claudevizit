import {useTemporaryWork,confirmDiscard} from '../services/temporary-work'
import {useEffect,useRef,useState} from 'react'
import {ImagePlus} from 'lucide-react'
import {deliver} from '../services/file-contract'
import {formatBytes,inspectImage,transformImage,type ImageMime,type ImageOptions,type ImageResult,type Resize} from '../services/image-tools'
import type {Translate} from '../i18n'
export type ImageTool='compress'|'target'|'resize'|'convert'
export function ImageTools({t,initial='compress',initialMime='image/jpeg',onPdf,onBatch,initialFile}:{t:Translate;initial?:ImageTool;initialMime?:ImageMime;onPdf?:(file:File)=>void;onBatch?:(file:File)=>void;initialFile?:File}){
 const [mode,setMode]=useState<ImageTool>(initial),[file,setFile]=useState<File>(),[info,setInfo]=useState<Awaited<ReturnType<typeof inspectImage>>>(),[result,setResult]=useState<ImageResult>()
 const [sourceUrl,setSourceUrl]=useState(''),[resultUrl,setResultUrl]=useState(''),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
 const [mime,setMime]=useState<ImageMime>(initialMime),[quality,setQuality]=useState(.8),[background,setBackground]=useState('#ffffff')
 const [resizeMode,setResizeMode]=useState<Resize['mode']>(initial==='resize'?'percent':'original'),[value,setValue]=useState(50),[width,setWidth]=useState(1080),[height,setHeight]=useState(1080),[ratio,setRatio]=useState(true)
 const [target,setTarget]=useState(1000),[allowResize,setAllowResize]=useState(false)
 const [rotation,setRotation]=useState<ImageOptions['rotation']>(0)
 const [delivered,setDelivered]=useState<ImageResult>()
 const dirty=busy||!!file&&(!result||delivered!==result);useTemporaryWork(dirty)
 const controller=useRef<AbortController|undefined>(undefined),gallery=useRef<HTMLInputElement|null>(null),camera=useRef<HTMLInputElement|null>(null)
 useEffect(()=>()=>controller.current?.abort(),[])
 useEffect(()=>{if(!file){setSourceUrl('');return}const url=URL.createObjectURL(file);setSourceUrl(url);return()=>URL.revokeObjectURL(url)},[file])
 useEffect(()=>{if(!result){setResultUrl('');return}const url=URL.createObjectURL(result.file);setResultUrl(url);return()=>URL.revokeObjectURL(url)},[result])
 function clearResult(){setResult(undefined);setMessage('');setError('')}
 function errorText(e:unknown){
  const key=e instanceof Error?e.message:''
  return ({size:t('Dosya boş veya 25 MiB sınırını aşıyor.','File is empty or exceeds 25 MiB.'),format:t('JPEG, PNG, WebP veya HEIC/HEIF seçin.','Choose JPEG, PNG, WebP or HEIC/HEIF.'),animation:t('Animasyonlu görseller desteklenmiyor.','Animated images are not supported.'),'heic-unavailable':t('Bu cihaz HEIC/HEIF açamıyor. JPEG veya PNG seçin.','This device cannot decode HEIC/HEIF. Choose JPEG or PNG.'),encoder:t('Tarayıcı seçilen çıktı biçimini kodlayamadı.','Browser could not encode the chosen format.'),dimensions:t('Geçersiz çözünürlük; en fazla 8192 piksel kenar ve 16 MP.','Invalid dimensions; maximum 8192 pixels per edge and 16 MP.'),pixels:t('Girdi 48 MP sınırını aşıyor.','Input exceeds 48 MP.'),target:t('Hedef 1 bayt–25 MB arasında olmalıdır.','Target must be 1 byte–25 MB.')})[key]??t('Görsel işlenemedi. Başka bir dosya veya ayar deneyin.','Could not process the image. Try another file or settings.')
 }
 async function choose(next?:File){
  if(!next||busy)return
  clearResult();setFile(undefined);setInfo(undefined);setBusy(true)
  const run=new AbortController();controller.current=run
  try{const data=await inspectImage(next,run.signal);run.signal.throwIfAborted();setFile(next);setInfo(data);setWidth(data.width);setHeight(data.height);setRotation(0)}
  catch(e){if(!run.signal.aborted)setError(errorText(e))}
  finally{if(controller.current===run){controller.current=undefined;setBusy(false)}}
 }
 const initialChosen=useRef(false)
 useEffect(()=>{if(initialFile&&!initialChosen.current){initialChosen.current=true;void choose(initialFile)}},[initialFile])
 function selectMode(next:ImageTool){if(next===mode)return;clearResult();setMode(next);if(next==='resize'){setResizeMode('percent');setValue(50)}else setResizeMode('original')}
 async function process(){
  if(!file||busy)return
  clearResult();setBusy(true)
  const run=new AbortController();controller.current=run
  const resize:Resize=resizeMode==='original'?{mode:'original'}:resizeMode==='dimensions'?{mode:'dimensions',width,height,keepRatio:ratio}:{mode:resizeMode,value}
  try{const out=await transformImage(file,{mime,resize,quality,background,rotation,targetBytes:mode==='target'?Math.round(target*1000):undefined,allowResize:mode==='target'&&allowResize},run.signal);run.signal.throwIfAborted();setResult(out)}
  catch(e){if(!run.signal.aborted)setError(errorText(e))}
  finally{if(controller.current===run){controller.current=undefined;setBusy(false)}}
 }
 async function output(share:boolean){if(!result)return;try{const status=await deliver(result.file,share);if(status!=='cancelled')setDelivered(result);setMessage(status==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):status==='shared'?t('Sistem paylaşımı tamamlandı; teslim doğrulanamaz.','System sharing completed; receipt cannot be verified.'):t('İndirme başlatıldı.','Download started.'))}catch{setError(t('Dosya teslim edilemedi.','Could not deliver the file.'))}}
 const entries=[['compress',t('Fotoğraf sıkıştır','Compress photo')],['target',t('Hedef boyuta küçült','Compress to target size')],['resize',t('Fotoğraf boyutlandır','Resize photo')],['convert',t('Format değiştir','Convert format')]] as const
 return <section className="screen-flow image-tools">
  <div className="page-heading"><div><h1>{mode==='target'?t('Fotoğrafı küçült','Reduce photo size'):entries.find(([key])=>key===mode)?.[1]}</h1><p>{t('Dosyanız cihazınızda işlenir; kaynak değiştirilmez ve arşive yazılmaz.','Files are processed on device; originals are unchanged and not archived.')}</p></div></div>
  <details className="panel"><summary>{t('Diğer görsel işlemleri','Other image operations')}</summary><div className="mode-switch" role="group" aria-label={t('Görsel aracı','Image utility')}>{entries.map(([key,label])=><button key={key} disabled={busy} aria-pressed={mode===key} onClick={()=>selectMode(key)}>{label}</button>)}</div></details>
  <div className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void choose(e.dataTransfer.files[0])}}>
   <ImagePlus className="dropzone-symbol" aria-hidden="true"/>
   <div><h2>{t('Görsel seç','Select image')}</h2><p>{t('JPEG, PNG, WebP; HEIC/HEIF cihaz desteğine bağlı. Animasyon desteklenmez.','JPEG, PNG, WebP; HEIC/HEIF depends on device support. Animation unsupported.')}</p></div>
   <input ref={gallery} type="file" hidden accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label={t('Görsel dosyası','Image file')} onChange={e=>{void choose(e.target.files?.[0]);e.target.value=''}}/>
   <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={e=>{void choose(e.target.files?.[0]);e.target.value=''}}/>
   <div className="actions"><button className="primary" disabled={busy} onClick={()=>gallery.current?.click()}>{t('Dosya seç','Choose file')}</button><button disabled={busy} onClick={()=>camera.current?.click()}>{t('Kamera','Camera')}</button><button disabled={busy} onClick={()=>void import('../services/demo-file').then(m=>m.demoImage()).then(choose).catch(()=>setError(t('Örnek oluşturulamadı.','Could not create sample.')))}>{t('Örnek görsel kullan','Use sample image')}</button>{file&&<button disabled={busy} onClick={()=>{if(confirmDiscard(t)){setFile(undefined);setInfo(undefined);clearResult()}}}>{t('Oturumu temizle','Clear session')}</button>}</div>
  </div>
  {busy&&<div className="notice image-progress" role="status">{t('Görsel işleniyor…','Processing image…')} <button onClick={()=>{controller.current?.abort();setMessage(t('İşlem iptal edildi.','Processing cancelled.'))}}>{t('İptal','Cancel')}</button></div>}
  {info&&file&&<div className="panel screen-flow"><h2>{t('Kaynak','Source')}</h2><p className="image-meta" data-testid="image-source" data-decode-ms={info.decodeMs}>{file.name} · {info.format.toUpperCase()} · {info.width} × {info.height} · {formatBytes(info.bytes)}</p>{sourceUrl&&<img className="utility-preview" alt={t('Kaynak görsel','Source image')} src={sourceUrl}/>}</div>}
  {info&&<fieldset className="panel screen-flow" disabled={busy} onChange={clearResult}><legend>{t('Çıktı ayarları','Output settings')}</legend>
   {mode==='target'&&<><div className="actions">{[100,500,1000].map(v=><button key={v} aria-pressed={target===v} onClick={()=>{setTarget(v);clearResult()}}>{v>=1000?v/1000+' MB':v+' KB'}</button>)}</div><label>{t('Hedef boyut (KB)','Target size (KB)')}<input type="number" min={.001} max={25000} step="any" value={target} onChange={e=>setTarget(Number(e.target.value))}/></label><label className="check"><input type="checkbox" checked={allowResize} onChange={e=>setAllowResize(e.target.checked)}/>{t('Gerekirse çözünürlüğü küçült','Reduce resolution if needed')}</label><p>{t('1 KB = 1000 bayt. Hedef için kalite düşebilir; sonuç garanti edilmez.','1 KB = 1000 bytes. Targeting may lower quality; success is not guaranteed.')}</p></>}
   <details className="advanced-image-options" open={mode!=='target'}><summary>{t('Gelişmiş ayarlar','Advanced settings')}</summary>
   <div className="form-grid"><label>{t('Çıktı formatı','Output format')}<select aria-label={t('Çıktı formatı','Output format')} value={mime} onChange={e=>setMime(e.target.value as ImageMime)}><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
   <label>{t('Döndür','Rotate')}<select value={rotation} onChange={e=>setRotation(Number(e.target.value) as ImageOptions['rotation'])}>{[0,90,180,270].map(v=><option key={v} value={v}>{v}°</option>)}</select></label></div>
   {mime==='image/jpeg'&&<><p className="notice">{t('JPEG şeffaflığı kaldırır. Arka plan rengini seçebilirsiniz.','JPEG removes transparency. Choose a background color.')}</p><label>{t('Arka plan rengi','Background color')}<input type="color" value={background} onChange={e=>setBackground(e.target.value)}/></label></>}
   {mime==='image/png'?<p>{t('PNG kayıpsızdır; kalite kaydırıcısı kullanılmaz.','PNG is lossless; quality slider is not used.')}</p>:<><div className="actions">{[[.95,t('Yüksek kalite','High quality')],[.8,t('Dengeli','Balanced')],[.5,t('Küçük dosya','Small file')]].map(([q,label])=><button key={q} aria-pressed={quality===q} onClick={()=>{setQuality(Number(q));clearResult()}}>{label}</button>)}</div><label>{t('Kalite','Quality')} {Math.round(quality*100)}%<input type="range" min={5} max={100} value={Math.round(quality*100)} onChange={e=>setQuality(Number(e.target.value)/100)}/></label></>}
   <label>{t('Çözünürlük','Resolution')}<select aria-label={t('Çözünürlük','Resolution')} value={resizeMode} onChange={e=>{setResizeMode(e.target.value as Resize['mode']);setValue(e.target.value==='long'?1080:50)}}><option value="original">{t('Orijinal','Original')}</option><option value="percent">{t('Yüzde','Percent')}</option><option value="long">{t('Maksimum uzun kenar','Maximum long edge')}</option><option value="dimensions">{t('Genişlik ve yükseklik','Width and height')}</option></select></label>
   {(resizeMode==='percent'||resizeMode==='long')&&<><div className="actions">{(resizeMode==='percent'?[50,75]:[1080,1200,1920]).map(v=><button key={v} aria-pressed={value===v} onClick={()=>{setValue(v);clearResult()}}>{v}{resizeMode==='percent'?'%':' px'}</button>)}</div><label>{t('Özel değer','Custom value')}<input type="number" min={1} value={value} onChange={e=>setValue(Number(e.target.value))}/></label></>}
   {resizeMode==='dimensions'&&<div className="form-grid"><label>{t('Genişlik','Width')}<input type="number" min={1} value={width} onChange={e=>setWidth(Number(e.target.value))}/></label><label>{t('Yükseklik','Height')}<input type="number" min={1} value={height} onChange={e=>setHeight(Number(e.target.value))}/></label><label className="check"><input type="checkbox" checked={ratio} onChange={e=>setRatio(e.target.checked)}/>{t('En-boy oranını koru','Keep aspect ratio')}</label></div>}
   <p>{t('Büyütme gerçek görüntü ayrıntısı eklemez.','Upscaling does not add real image detail.')}</p>
   </details><button className="primary" onClick={()=>void process()}>{t('Görseli işle','Process image')}</button>
  </fieldset>}

  {error&&<p role="alert" className="notice">{error}</p>}{message&&<p role="status">{message}</p>}
  {result&&info&&<div className="panel screen-flow"><h2>{t('Sonuç','Result')}</h2>{resultUrl&&<img className="utility-preview" src={resultUrl} alt={t('Çıktı görseli','Output image')}/>}<p data-testid="image-result" data-ms={result.elapsedMs} data-attempts={result.attempts} data-bytes={result.file.size} data-width={result.width} data-height={result.height}>{result.file.type} · {result.width} × {result.height} · {result.file.size} {t('bayt','bytes')} ({formatBytes(result.file.size)})</p>
   <p>{t('Boyut farkı','Size difference')}: {formatBytes(Math.abs(info.bytes-result.file.size))} · {((1-result.file.size/info.bytes)*100).toFixed(1)}% {t('küçülme','reduction')}{result.file.size>info.bytes?' · '+t('Kaynak dosyadan büyük','Larger than source'):''}</p>
   {result.targetMet!==undefined&&<p role="status">{result.targetMet?t('Hedefe ulaşıldı','Target reached'):t('Hedefe ulaşılamadı','Target not reached')} · {result.attempts} {t('deneme','attempts')}{result.quality<.2?' · '+t('Çok düşük kalite','Very low quality'):''}</p>}
   <div className="actions">{resultUrl&&<a className="button primary" href={resultUrl} download={result.file.name} onClick={()=>{setDelivered(result);setMessage(t('İndirme başlatıldı.','Download started.'))}}>{t('İndir','Download')}</a>}{resultUrl&&<a className="button" href={resultUrl} target="_blank" rel="noopener noreferrer">{t('Görseli aç','Open image')}</a>}{onBatch&&<button onClick={()=>onBatch(result.file)}>{t('Toplu işleme aktar','Send to batch')}</button>}{onPdf&&<button onClick={()=>onPdf(result.file)}>{t('PDF oluştur','Create PDF')}</button>}{typeof navigator.share==='function'&&<button onClick={()=>void output(true)}>{t('Paylaş','Share')}</button>}</div></div>}
 </section>
}
