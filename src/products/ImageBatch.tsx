import {useEffect,useRef,useState} from 'react'
import {Check,Download,Eye,FileImage,ImagePlus,Play,RefreshCw,Trash2,X} from 'lucide-react'
import type {Translate} from '../i18n'
import {addBatch,batchSummary,batchZip,defaultBatch,processBatchFile,retryBatch,runBatch,type BatchOptions,type BatchRow} from '../services/batch-engine'
import {formatBytes,type ImageMime} from '../services/image-tools'
import {deliver} from '../services/file-contract'
import {confirmDiscard,useTemporaryWork} from '../services/temporary-work'

type Preset='web'|'product'|'target'|'custom'|'clean'
const makeOptions=(preset:Preset):BatchOptions=>{
 const base=defaultBatch(preset==='target'?'batch-target':preset==='clean'?'batch-clean':'batch-resize')
 const naming={base:preset==='web'?'web':preset==='product'?'product':'',numbered:true}
 if(preset==='web')return {...base,...naming,mime:'image/webp',resize:{mode:'long',value:1600}}
 if(preset==='product')return {...base,...naming,mime:'image/jpeg',resize:{mode:'dimensions',width:1200,height:1200,keepRatio:true},fit:'pad'}
 if(preset==='custom')return {...base,...naming,mode:'batch-convert',resize:{mode:'original'}}
 return {...base,...naming}
}
const presets=[['web','Web sitesi','Website'],['product','Ürün fotoğrafı','Product photos'],['target','Hedef KB','Target KB'],['custom','Özel','Custom'],['clean','Metadata temizle','Clean metadata']] as const
function errorText(code:string|undefined,t:Translate){
 const messages:Record<string,string>={
  format:t('Desteklenmeyen veya bozuk dosya. JPEG, PNG ya da WebP deneyin.','Unsupported or corrupt file. Try JPEG, PNG or WebP.'),
  image:t('Görsel açılamadı; dosyayı yeniden dışa aktarın.','Could not decode the image; export it again.'),
  size:t('Dosya boş veya 25 MiB sınırını aşıyor.','File is empty or exceeds the 25 MiB limit.'),
  pixels:t('Görsel 48 megapiksel sınırını aşıyor.','Image exceeds the 48 megapixel limit.'),
  dimensions:t('Boyut geçersiz veya çıktı 16 megapiksel sınırını aşıyor.','Invalid dimensions or output exceeds 16 megapixels.'),
  animation:t('Animasyonlu görsel desteklenmiyor.','Animated images are not supported.'),
  'heic-unavailable':t('Bu tarayıcı HEIC açamıyor. JPEG veya PNG olarak kaydedin.','This browser cannot decode HEIC. Save as JPEG or PNG.'),
  encoder:t('Bu tarayıcı seçilen formatı üretemiyor. JPEG veya PNG deneyin.','This browser cannot encode the selected format. Try JPEG or PNG.'),
  'target-unmet':t('Hedef KB değerine ulaşılamadı. Daha büyük hedef seçin veya çözünürlüğü azaltmaya izin verin.','Target size could not be reached. Increase the target or allow downscaling.'),
  target:t('Hedef değer 1–25.000 KB olmalı.','Target must be between 1 and 25,000 KB.'),
  'output-limit':t('Toplam çıktı 50 MiB sınırını aşıyor. Daha küçük gruplar kullanın.','Total output exceeds 50 MiB. Use smaller batches.'),
  'input-limit':t('100 dosya veya 80 MiB giriş sınırı aşıldı.','The 100-file or 80 MiB input limit was exceeded.'),
  cancelled:t('İşlem iptal edildi; yeniden deneyebilirsiniz.','Cancelled; you can retry.'),
 }
 return messages[code??'']??t('İşlem tamamlanamadı. Dosyayı veya ayarları kontrol edin.','Could not finish. Check the file or settings.')
}
type Comparison={source:File;output:File;width?:number;height?:number}
function Preview({comparison,t}:{comparison:Comparison;t:Translate}){
 const [urls,setUrls]=useState<string[]>([])
 useEffect(()=>{const next=[URL.createObjectURL(comparison.source),URL.createObjectURL(comparison.output)];setUrls(next);return()=>next.forEach(URL.revokeObjectURL)},[comparison])
 return <div className="batch-compare"><h3>{t('Önce / sonra','Before / after')}</h3><div className="batch-compare-grid">{[comparison.source,comparison.output].map((file,i)=><figure key={i}><figcaption>{i?t('Çıktı','Output'):t('Kaynak','Original')} · {formatBytes(file.size)}</figcaption>{urls[i]&&<img src={urls[i]} alt={i?t('Örnek çıktı','Sample output'):t('Kaynak görsel','Original image')}/>}<p>{i&&comparison.width&&comparison.height?comparison.width+' × '+comparison.height+' px':file.name}</p></figure>)}</div><p>{t('Görsel kaliteyi gözle kontrol edin.','Visually review the image quality.')}</p></div>
}
export default function ImageBatch({t}:{t:Translate}){
 const [preset,setPreset]=useState<Preset>('web'),[options,setOptions]=useState<BatchOptions>(()=>makeOptions('web'))
 const [rows,setRows]=useState<BatchRow[]>([]),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),[preview,setPreview]=useState<Comparison>(),[delivered,setDelivered]=useState<BatchRow[]>()
 const picker=useRef<HTMLInputElement>(null),controller=useRef<AbortController|undefined>(undefined),mounted=useRef(true)
 const summary=batchSummary(rows),locked=rows.some(r=>r.status==='done')
 useTemporaryWork(busy||rows.length>0&&delivered!==rows)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;controller.current?.abort()}},[])
 function add(files:File[]){if(!files.length||controller.current)return;try{setRows(addBatch(rows,files,options.mode));setError('');setPreview(undefined)}catch{setError(t('En fazla 100 dosya ve toplam 80 MiB kaynak seçebilirsin.','Choose at most 100 files and 80 MiB of input.'))}}
 function select(next:Preset){if(busy||locked)return;setPreset(next);setOptions(makeOptions(next));setPreview(undefined)}
 function patch(next:Partial<BatchOptions>){setOptions(o=>({...o,...next}));setPreview(undefined)}
 async function job(work:(signal:AbortSignal)=>Promise<void>){
  if(controller.current)return
  const c=new AbortController();controller.current=c;setBusy(true);setError('');setNotice('')
  try{await work(c.signal)}catch(e){if(mounted.current)setError(c.signal.aborted?t('İşlem iptal edildi.','Operation cancelled.'):errorText(e instanceof Error?e.message:undefined,t))}
  finally{if(controller.current===c)controller.current=undefined;if(mounted.current)setBusy(false)}
 }
 function start(retry=false){void job(async signal=>{setPreview(undefined);await runBatch(retry?retryBatch(rows):rows,options,signal,next=>{if(mounted.current)setRows(next)});if(signal.aborted&&mounted.current)setNotice(t('İşlem iptal edildi; tamamlanan çıktılar hazır.','Cancelled; completed outputs are available.'))})}
 async function demo(){await job(async signal=>{const {demoImage}=await import('../services/demo-file');const file=await demoImage();signal.throwIfAborted();setRows(addBatch(rows,[1,2,3].map(i=>new File([file],`sample-${i}.png`,{type:'image/png'})),options.mode));setPreview(undefined)})}
 async function zip(){await job(async signal=>{const file=await batchZip(rows,signal);await deliver(new File([file],'imagebatch.zip',{type:'application/zip'}));if(rows.every(r=>r.status==='done'))setDelivered(rows);setNotice(t('ZIP indirme başlatıldı.','ZIP download started.'))})}
 function reconfigure(){if(!confirm(t('Tamamlanan çıktılar listeden kaldırılacak. ZIP’i indirdiğinizden emin olun. Yalnız kalan kaynaklar tutulacak.','Completed outputs will be removed. Make sure you downloaded the ZIP. Only remaining sources are kept.')))return;setRows(old=>old.filter(r=>r.status!=='done').map(r=>({...r,status:'waiting',error:undefined,ms:undefined})));setPreview(undefined);setDelivered(undefined)}
 function clear(){if(confirmDiscard(t)){setRows([]);setPreview(undefined);setNotice('');setError('');setDelivered(undefined)}}
 const state=(r:BatchRow)=>({waiting:t('Bekliyor','Waiting'),validating:t('Doğrulanıyor','Validating'),processing:t('İşleniyor','Processing'),done:t('Hazır','Ready'),failed:t('Hata','Failed'),cancelled:t('İptal','Cancelled')})[r.status]
 return <div className="product-flow">
  <section className="product-section-intro"><span className="product-eyebrow">IMAGEBATCH</span><h1>{t('Görselleri tek seferde hazırla','Prepare images in one go')}</h1><p>{t('Bir şablon seç, dosyalarını ekle ve tüm sonuçları indir.','Choose a preset, add files and download all results.')}</p></section>
  <div className="batch-layout">
   <section className="product-panel batch-settings"><div className="product-step"><span>1</span><h2>{t('Çıktı ayarları','Output settings')}</h2></div>
    <div className="product-chips" role="group" aria-label={t('Şablon','Preset')}>{presets.map(([id,tr,en])=><button key={id} aria-pressed={preset===id} disabled={busy||locked} onClick={()=>select(id)}>{preset===id&&<Check size={15}/>} {t(tr,en)}</button>)}</div>
    <fieldset disabled={busy||locked} className="batch-form">
     {preset!=='clean'&&<><label>{t('Format','Format')}<select value={options.mime} onChange={e=>patch({mime:e.target.value as ImageMime})}><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></label>
      {options.mime!=='image/png'&&<label>{t('Kalite','Quality')} · {Math.round(options.quality*100)}%<input type="range" min=".05" max="1" step=".05" value={options.quality} onChange={e=>patch({quality:+e.target.value})}/></label>}
      {preset==='custom'&&<label>{t('Çözünürlük','Resolution')}<select value={options.mode==='batch-convert'?'original':options.resize.mode==='dimensions'?'dimensions':'long'} onChange={e=>patch(e.target.value==='original'?{mode:'batch-convert',resize:{mode:'original'}}:e.target.value==='dimensions'?{mode:'batch-resize',resize:{mode:'dimensions',width:1200,height:1200,keepRatio:true},fit:'contain'}:{mode:'batch-resize',resize:{mode:'long',value:1600}})}><option value="original">{t('Orijinal boyut','Original size')}</option><option value="long">{t('En uzun kenar','Maximum edge')}</option><option value="dimensions">{t('Sınır kutusu','Bounding box')}</option></select></label>}
      {preset==='product'||preset==='custom'&&options.resize.mode==='dimensions'?<div className="form-grid"><label>{t('Genişlik (px)','Width (px)')}<input type="number" min="1" max="8192" value={options.resize.mode==='dimensions'?options.resize.width:1200} onChange={e=>patch({resize:{mode:'dimensions',width:+e.target.value,height:options.resize.mode==='dimensions'?options.resize.height:1200,keepRatio:true}})}/></label><label>{t('Yükseklik (px)','Height (px)')}<input type="number" min="1" max="8192" value={options.resize.mode==='dimensions'?options.resize.height:1200} onChange={e=>patch({resize:{mode:'dimensions',width:options.resize.mode==='dimensions'?options.resize.width:1200,height:+e.target.value,keepRatio:true}})}/></label></div>:preset==='target'?<><label>{t('Hedef boyut (KB)','Target size (KB)')}<input type="number" min="1" max="25000" value={options.target/1000} onChange={e=>patch({target:Math.round(+e.target.value*1000)})}/></label><label className="check"><input type="checkbox" checked={options.allowResize} onChange={e=>patch({allowResize:e.target.checked})}/>{t('Gerekirse çözünürlüğü küçült','Downscale if needed')}</label><p>{t('Hedef garanti edilmez; ulaşılmayan dosya hata olarak işaretlenir.','Target is not guaranteed; unmet files are marked failed.')}</p></>:options.mode==='batch-convert'?null:<label>{t('En uzun kenar (px)','Maximum edge (px)')}<input type="number" min="1" max="8192" value={options.resize.mode==='long'?options.resize.value:1600} onChange={e=>patch({resize:{mode:'long',value:+e.target.value}})}/></label>}
      {preset==='product'&&<p>{t('Oran korunur, boş alan beyaz arka planla doldurulur.','Aspect ratio is preserved; empty space is padded in white.')}</p>}
     </>}
     {preset==='clean'&&<p>{t('Yeni doğrulanmış PNG oluşturulur. EXIF/IPTC/XMP temizlenir; görünen kişisel bilgiler kalır.','Creates a verified PNG without EXIF/IPTC/XMP. Visible private information remains.')}</p>}
     <label>{t('Dosya adı (isteğe bağlı)','File name (optional)')}<input maxLength={100} placeholder={t('Orijinal isim','Original name')} value={options.base} onChange={e=>patch({base:e.target.value})}/></label><label className="check"><input type="checkbox" checked={options.numbered} onChange={e=>patch({numbered:e.target.checked})}/>{t('Sıralı numaralar ekle','Add sequence numbers')}</label>
    </fieldset>{locked&&<p className="notice">{t('Tamamlanan çıktıların ayarları sabit. Hedefe ulaşmayan dosyalar için önce ZIP’i indir, ardından yalnızca kalan dosyaları farklı ayarlarla yeniden işle.','Completed outputs use fixed settings. Download the ZIP, then reprocess remaining files with new settings.')}</p>}{locked&&summary.failed+summary.cancelled>0&&<button disabled={busy} onClick={reconfigure}>{t('Kalan dosyaların ayarlarını değiştir','Change settings for remaining files')}</button>}
   </section>
   <section className="product-panel batch-files"><div className="product-step"><span>2</span><h2>{t('Dosyalarını ekle','Add your files')}</h2></div>
    <div className="product-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)add([...e.dataTransfer.files])}}>
     <ImagePlus size={38}/><strong>{t('Görselleri buraya bırak','Drop images here')}</strong><p>JPEG · PNG · WebP · HEIC*</p><input hidden ref={picker} multiple type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label={t('Görsel dosyaları','Image files')} onChange={e=>{add([...e.target.files??[]]);e.target.value=''}}/>
     <div className="actions"><button className="primary" disabled={busy} onClick={()=>picker.current?.click()}>{t('Dosya seç','Choose files')}</button><button disabled={busy} onClick={()=>void demo()}>{t('Örnek kullan','Use sample')}</button></div>
    </div><p className="product-hint">{t('En fazla 100 dosya, 80 MiB kaynak. *HEIC cihaz desteğine bağlı.','Up to 100 files or 80 MiB input. *HEIC depends on device support.')}</p>
    {rows.length>0&&<><div className="batch-list-header"><strong>{rows.length} {t('dosya','files')}</strong><button className="plain" disabled={busy} onClick={clear}><Trash2 size={18}/>{t('Temizle','Clear')}</button></div><ul className="product-file-list">{rows.map(r=><li key={r.id}><FileImage size={23}/><div className="product-file-text"><strong>{r.source.name}</strong><small>{formatBytes(r.source.size)}{r.output?' → '+formatBytes(r.output.size):''} · {state(r)}{r.error?' · '+errorText(r.error,t):''}</small>{r.output&&<small>{r.output.name} {r.width&&r.height?` · ${r.width}×${r.height}`:''}</small>}</div><div className="file-actions">{r.output&&<button disabled={busy} className="icon-button" aria-label={t('Karşılaştır','Compare')+' '+r.source.name} onClick={()=>setPreview({source:r.source,output:r.output!,width:r.width,height:r.height})}><Eye size={18}/></button>}{r.output&&<button disabled={busy} className="icon-button" aria-label={t('İndir','Download')+' '+r.output.name} onClick={()=>void job(async()=>{await deliver(r.output!)})}><Download size={18}/></button>}<button className="icon-button" disabled={busy} aria-label={t('Çıkar','Remove')+' '+r.source.name} onClick={()=>{setRows(old=>old.filter(x=>x.id!==r.id));setPreview(undefined)}}><X size={18}/></button></div></li>)}</ul></>}
    <div className="actions"><button disabled={busy||!rows.length} onClick={()=>void job(async signal=>{const result=await processBatchFile(rows[0].source,options,signal);setPreview({source:rows[0].source,output:result.file,width:result.width,height:result.height})})}>{t('İlk dosyayı önizle','Preview first file')}</button></div>{preview&&<Preview comparison={preview} t={t}/>}
   </section>
  </div>
  <section className="product-panel batch-output"><div className="product-step"><span>3</span><h2>{t('İşle ve indir','Process and download')}</h2></div>
   <div className="batch-metrics"><div><small>{t('Hazır','Ready')}</small><strong>{summary.done}/{rows.length}</strong></div><div><small>{t('Kaynak','Input')}</small><strong>{formatBytes(summary.input)}</strong></div><div><small>{t('Çıktı','Output')}</small><strong>{formatBytes(summary.output)}</strong></div></div>
   <progress aria-label={t('İşlem ilerlemesi','Processing progress')} max={Math.max(1,rows.length)} value={summary.done+summary.failed+summary.cancelled}/><p role="status">{summary.failed} {t('hata','failed')} · {summary.cancelled} {t('iptal','cancelled')}{summary.done>0?' · '+t('Başarılı dosyalarda','Successful files')+' '+formatBytes(Math.abs(summary.successfulInput-summary.output))+' '+(summary.output<=summary.successfulInput?t('azalma','reduction'):t('artış','increase')):''}{notice?' · '+notice:''}</p>{error&&<p role="alert" className="notice">{error}</p>}
   <div className="actions"><button className="primary" disabled={busy||!rows.some(r=>r.status==='waiting')} onClick={()=>start()}><Play size={18}/>{t('Toplu işlemi başlat','Start batch')}</button>{busy&&<button onClick={()=>controller.current?.abort()}>{t('İptal et','Cancel')}</button>}<button disabled={busy||!summary.failed&&!summary.cancelled} onClick={()=>start(true)}><RefreshCw size={18}/>{t('Yeniden dene','Retry')}</button><button className="primary" disabled={busy||!summary.done} onClick={()=>void zip()}><Download size={18}/>{t('ZIP indir','Download ZIP')}</button></div>
   <p className="product-hint">{t('ZIP yalnızca başarılı çıktıları içerir. Kaynak dosyalar değiştirilmez.','ZIP includes successful outputs only. Original files are not modified.')}</p>
  </section>
 </div>
}
