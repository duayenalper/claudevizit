import {useEffect,useRef,useState} from 'react'
import {FileText,Image,ScanLine,Layers,Workflow,ContactRound,Search,Star,Keyboard,QrCode} from 'lucide-react'
import {QuickCardWidget,QUICK_CARD_DRAFT_KEY} from './QuickCardWidget'
import type {PersonalCard} from '../services/my-card-contract'
type T=(tr:string,en:string)=>string
const groups=[
 ['Kartvizit ve kişiler','Cards and contacts','cards',ContactRound,[
  ['scan','Kartvizit tara','Scan business card','qr'],
  ['archive','Kartvizitler','Cards','excel csv vcf'],
  ['my-card','Kartvizitim','My Card','digital qr'],
  ['bridge','Rehber','Contacts','vcf'],
  ['settings','Ayarlar ve yedekleme','Settings and backup','backup json vault kasa']
 ]],
 ['Görsel araçları','Image tools','image',Image,[
  ['target','Hedef boyuta küçült','Reduce to target size','500 kb 1 mb 2 mb fotoğraf küçült'],
  ['compress','Fotoğraf sıkıştır','Compress photo','jpeg jpg png kalite quality'],
  ['resize','Fotoğraf boyutlandır','Resize image','piksel çözünürlük pixels'],
  ['convert','Format değiştir','Convert image','jpg png webp heic'],
  ['signature','Görsel imza ekle','Add visual signature','imza'],
  ['watermark','Filigran ekle','Add watermark','logo'],
  ['image-redact','Görselde hassas bilgileri gizle','Redact image','karart'],
  ['photo-metadata','Fotoğraf bilgilerini incele','Inspect photo metadata','exif gps'],
  ['clean-photo','Fotoğraf metadata temizle','Clean photo metadata','exif gps']
 ]],
 ['PDF araçları','PDF tools','pdf',FileText,[
  ['pdf-create','Fotoğraflardan PDF oluştur','Images to PDF','jpg pdf'],
  ['pdf-merge','PDF birleştir','Merge PDF','combine'],
  ['pdf-split','PDF ayır','Split PDF','sayfa extract'],
  ['pdf-edit','PDF sayfalarını düzenle','Edit PDF pages','rotate reorder'],
  ['pdf-compress','PDF boyutunu küçült','Reduce PDF size','compress raster'],
  ['pdf-render','PDF’i görsele dönüştür','PDF to images','jpg png'],
  ['pdf-text','PDF’den metin çıkar','Extract PDF text','txt'],
  ['pdf-redact','PDF’de hassas bilgileri gizle','Redact PDF','karart'],
  ['pdf-metadata','PDF belge bilgilerini temizle','Clean PDF metadata','metadata'],
  ['two-sided','Ön ve arka yüz PDF oluştur','Two-sided document PDF','kimlik']
 ]],
 ['Belge ve üretkenlik','Document & productivity','document',ScanLine,[
  ['document','Belge tara','Document scanner','kamera scan'],
  ['multi-document','Çok sayfalı belge tara','Scan multiple pages','scan'],
  ['text-ocr','Görselden metin çıkar','Extract text from image','ocr metin yazı'],
  ['prepare-document','Evrak hazırla','Prepare document','başvuru'],
  ['education','Eğitim materyali hazırlama','Educational material preparation','soru duayen pdf cevap eğitim']
 ]],
 ['Toplu işlemler','Batch operations','batch',Layers,[
  ['batch-compress','Toplu fotoğraf sıkıştır','Batch image compressor',''],
  ['batch-target','Toplu hedef boyut','Batch target size','500 kb'],
  ['batch-resize','Toplu boyutlandır','Batch resize',''],
  ['batch-convert','Toplu format dönüştür','Batch converter','webp'],
  ['batch-clean','Toplu metadata temizle','Batch metadata removal','exif'],
  ['batch-watermark','Toplu filigran','Batch watermark',''],
  ['batch-ocr','Toplu OCR','Batch OCR','metin'],
  ['batch-pdf-text','Toplu PDF metin','Batch PDF text',''],
  ['batch-rename','Toplu isimlendir','Batch rename',''],
  ['batch-inspect','Toplu metadata incele','Batch metadata inspection',''],
  ['batch-pdf-clean','Toplu PDF metadata','Batch PDF metadata','']
 ]],
 ['Hazır iş akışları','Ready-made workflows','workflow',Workflow,[
  ['workflow','İş Akışları','Workflows','şablon preset'],
  ['workflow-web','Web sitesi görselleri','Website images','webp'],
  ['workflow-commerce','E-ticaret ürün görselleri','Product images',''],
  ['workflow-privacy','Güvenli fotoğraf paylaşımı','Private photo sharing',''],
  ['workflow-application','Başvuru evrakı','Application documents',''],
  ['workflow-text','Belgeden metin çıkarma','Document text extraction','ocr'],
  ['workflow-pdf-privacy','PDF metadata iş akışı','PDF metadata workflow','']
 ]]
] as const
type ChipId='all'|'favorites'|'cards'|'image'|'pdf'|'document'|'batch'|'workflow'
const chips:readonly{id:ChipId;tr:string;en:string}[]=[
 {id:'all',tr:'Tümü',en:'All'},
 {id:'favorites',tr:'Favoriler',en:'Favorites'},
 {id:'cards',tr:'Kartvizit & Kişi',en:'Cards & people'},
 {id:'image',tr:'Görsel',en:'Image'},
 {id:'pdf',tr:'PDF',en:'PDF'},
 {id:'document',tr:'Belge & OCR',en:'Docs & OCR'},
 {id:'batch',tr:'Toplu İşlem',en:'Batch'},
 {id:'workflow',tr:'Hazır İş Akışları',en:'Workflows'},
]
const entries=groups.flatMap(([tr,en,chip,Icon,items])=>items.map(([id,title,english,keywords])=>({id,title,english,keywords,tr,en,chip,Icon,accent:Icon===FileText?'coral':Icon===ScanLine?'jade':undefined})))
const bentoIds=['target','pdf-create','text-ocr','batch-compress','workflow'] as const
const popularWorkflowIds=['workflow-web','workflow-commerce','workflow-privacy','workflow-application','target','pdf-create','text-ocr','batch-compress'] as const
const standard=new Set(['scan','target','pdf-create','text-ocr','document','pdf-merge','pdf-split','pdf-compress','convert','resize','compress','pdf-text','pdf-render','multi-document','pdf-edit','archive','my-card','bridge','settings','education','prepare-document'])
const normalize=(s:string)=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i')
function load(key:string):string[]{try{const value:unknown=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(value)?value.filter((id):id is string=>typeof id==='string'&&entries.some(e=>e.id===id)).slice(0,entries.length):[]}catch{return []}}
function save(key:string,value:string[]){try{localStorage.setItem(key,JSON.stringify(value))}catch{/* optional preferences */}}
function badge(id:string):'batch'|'pro'|undefined{
 if(id.startsWith('batch-')||id==='batch-compress')return 'batch'
 if(!standard.has(id))return 'pro'
 return undefined
}
export function ToolCenter({t,open,home=false,ocrStatus,prepareOcr,ocrLoading,onCommand}:{t:T;open:(id:string)=>void;home?:boolean;ocrStatus:string;prepareOcr:()=>void;ocrLoading:boolean;onCommand?:()=>void}){
 const [query,setQuery]=useState(''),[chip,setChip]=useState<ChipId>('all'),[favorites,setFavorites]=useState(()=>load('claudevizit-tool-favorites')),[recent,setRecent]=useState(()=>load('claudevizit-tool-recent'))
 const [pdf,setPdf]=useState(''),[pdfBusy,setPdfBusy]=useState(false)
 const searchRef=useRef<HTMLInputElement>(null)
 const controller=useRef<AbortController|undefined>(undefined)
 useEffect(()=>()=>controller.current?.abort(),[])
 async function pdfCheck(prepare:boolean){
  if(controller.current)return
  const run=new AbortController();controller.current=run;setPdfBusy(true)
  try{const engine=await import('../services/pdf-engine');run.signal.throwIfAborted();if(prepare)await engine.preparePdfResources(run.signal,(done,total)=>setPdf(done+'/'+total));if(!run.signal.aborted)setPdf(await engine.pdfResourcesReady()?'ready':'missing')}
  catch{if(!run.signal.aborted)setPdf('failed')}finally{if(!run.signal.aborted)setPdfBusy(false);controller.current=undefined}
 }
 const select=(id:string)=>{const next=[id,...recent.filter(x=>x!==id)].slice(0,8);setRecent(next);save('claudevizit-tool-recent',next);open(id)}
 const toggle=(id:string)=>{const next=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];setFavorites(next);save('claudevizit-tool-favorites',next)}
 const customize=(draft:PersonalCard)=>{try{sessionStorage.setItem(QUICK_CARD_DRAFT_KEY,JSON.stringify(draft))}catch{/* private mode */}open('my-card')}
 const tile=(e:typeof entries[number])=>{
  const mark=badge(e.id)
  return <article className="tool-tile" key={e.id} data-accent={e.accent}>
   <button className="tool-open" onClick={()=>select(e.id)}><e.Icon/><span><strong>{t(e.title,e.english)}{mark&&<em className={'tool-badge tool-badge-'+mark}>{mark==='batch'?t('Toplu','Batch'):'Pro'}</em>}</strong><small>{t(e.tr,e.en)}</small></span></button>
   <button className="tool-star" aria-label={t('Favori araç: ','Favorite tool: ')+t(e.title,e.english)} aria-pressed={favorites.includes(e.id)} onClick={()=>toggle(e.id)}><Star fill={favorites.includes(e.id)?'currentColor':'none'} size={18}/></button>
  </article>
 }
 const subset=(ids:readonly string[])=>ids.flatMap(id=>entries.filter(e=>e.id===id))
 const filtered=entries.filter(e=>{
  if(chip==='favorites'&&!favorites.includes(e.id))return false
  if(chip!=='all'&&chip!=='favorites'&&e.chip!==chip)return false
  return normalize(query).split(/\s+/).every(word=>!word||normalize([e.title,e.english,e.keywords,e.tr,e.en].join(' ')).includes(word))
 })
 const catalogGroups=groups.filter(([, , id])=>chip==='all'||chip==='favorites'||chip===id)
 return <section className="tool-center">
 <h1>{home?t('Bugün ne yapmak istiyorsunuz?','What would you like to do today?'):t('Araçlar','Tools')}</h1>
 {home&&!query.trim()&&<>
  <div className="home-bento-hero">
   <div className="home-bento-copy">
    <p className="home-bento-kicker">{t('Dijital Kimliğin ve Belge Stüdyon — Tamamen Cihazında','Your digital identity and document studio — entirely on-device')}</p>
    <div className="home-bento-cta daily-actions">
     <button type="button" className="primary daily-primary" aria-label={t('Kartvizit tara Kamerayla çek veya fotoğraf seç.','Scan business card Take or choose a photo.')} onClick={()=>select('scan')}><ScanLine/><span><strong>{t('Kartvizit Tara','Scan business card')}</strong><small>{t('Kamerayla çek veya fotoğraf seç.','Take or choose a photo.')}</small></span></button>
     <button type="button" className="soft" onClick={()=>onCommand?onCommand():searchRef.current?.focus()}><Keyboard/><span><strong>{t('Hızlı Araç Aç','Open quick tool')}</strong><small>Cmd/Ctrl+K</small></span></button>
    </div>
    <label className="tool-search home-bento-search"><Search size={20}/><input ref={searchRef} type="search" aria-label={t('Araç ara','Search tools')} placeholder={t('Tüm araçlarda ara','Search all tools')} value={query} onChange={e=>{setQuery(e.target.value);setChip('all')}}/></label>
   </div>
   <QuickCardWidget t={t} onCustomize={customize}/>
  </div>
  <div className="home-bento-grid" aria-label={t('Sık kullanılan araçlar','Popular tools')}>
   {subset(bentoIds).map(e=><button key={e.id} type="button" className={'home-bento-card'+(e.id==='workflow'?' home-bento-spotlight':'')} onClick={()=>select(e.id)}><e.Icon/><span><strong>{e.id==='target'?t('Fotoğraf Küçült','Shrink photo'):e.id==='pdf-create'?t('Görselden PDF','Images to PDF'):e.id==='text-ocr'?t('OCR Metin Çıkar','Extract OCR text'):e.id==='batch-compress'?t('Toplu İşlem','Batch processing'):t('Hazır İş Akışları','Ready-made workflows')}</strong><small>{t(e.tr,e.en)}</small></span></button>)}
   <button type="button" className="home-bento-card" onClick={()=>open('quick-qr')}><QrCode/><span><strong>{t('Hızlı QR','Quick QR')}</strong><small>{t('Metinden yerel QR','Local QR from text')}</small></span></button>
   <button type="button" className="home-bento-card" onClick={()=>open('tools')}><Layers/><span><strong>{t('Tüm araçları keşfet','Explore all tools')}</strong><small>{t('47 araçlık katalog','Full tool catalog')}</small></span></button>
  </div>
 </>}
 {!(home&&!query.trim())&&<>
  {!home&&!query.trim()&&chip==='all'&&<section className="tool-popular" aria-label={t('En Popüler İş Akışları','Most popular workflows')}>
   <h2>{t('En Popüler İş Akışları','Most popular workflows')}</h2>
   <div className="tool-popular-track">{subset(popularWorkflowIds).map(e=><button key={e.id} type="button" className="tool-popular-card" onClick={()=>select(e.id)}><e.Icon/><span><strong>{t(e.title,e.english)}</strong><small>{t(e.tr,e.en)}</small></span></button>)}</div>
  </section>}
  <label className="tool-search"><Search size={20}/><input ref={searchRef} type="search" aria-label={t('Araç ara','Search tools')} placeholder={t('Tüm araçlarda ara','Search all tools')} value={query} onChange={e=>{setQuery(e.target.value);if(e.target.value.trim())setChip('all')}}/></label>
  {!home&&<div className="tool-chips" role="tablist" aria-label={t('Araç filtreleri','Tool filters')}>{chips.map(c=><button key={c.id} type="button" role="tab" aria-selected={chip===c.id} className={chip===c.id?'active':''} onClick={()=>setChip(c.id)}>{t(c.tr,c.en)}</button>)}</div>}
  {!home&&!query.trim()&&chip==='all'&&recent.length>0&&<details className="panel" open><summary>{t('Son kullanılanlar','Recently used')}</summary><div className="tool-grid">{subset(recent).map(tile)}</div></details>}
  {filtered.length===0&&<p role="status">{t('Eşleşen araç bulunamadı.','No matching tools.')}</p>}
  {catalogGroups.map(([tr,en,id])=>{
   const rows=filtered.filter(e=>e.chip===id)
   return rows.length>0&&<details className="panel tool-category-panel" key={id} open><summary>{t(tr,en)}</summary><div className="tool-grid">{rows.map(tile)}</div></details>
  })}
 </>}
 {!home&&<details className="panel"><summary>{t('Çevrimdışı kullanım ve yardım','Offline resources and help')}</summary><p role="status">{ocrStatus}</p><button disabled={ocrLoading} onClick={prepareOcr}>{t('OCR kaynaklarını hazırla','Prepare OCR resources')}</button><p>{t('PDF kaynakları ayrıca hazırlanabilir. Uygulama önbelleği etkin olmalıdır.','PDF resources can be prepared separately. The app cache must be active.')}</p><div className="actions"><button disabled={pdfBusy} onClick={()=>void pdfCheck(false)}>{t('PDF durumunu kontrol et','Check PDF readiness')}</button><button disabled={pdfBusy} onClick={()=>void pdfCheck(true)}>{t('PDF kaynaklarını hazırla','Prepare PDF resources')}</button></div><p role="status">{pdf==='ready'?t('PDF kaynakları hazır.','PDF resources ready.'):pdf==='missing'?t('PDF kaynakları eksik.','PDF resources missing.'):pdf==='failed'?t('PDF hazırlığı doğrulanamadı. Yeniden deneyin.','PDF preparation could not be verified. Retry.'):pdf}</p><p>{t('iPhone: Safari paylaşım menüsünden Ana Ekrana Ekle. Android: tarayıcı menüsünden kurulum seçeneğini kullanın (varsa).','iPhone: Add to Home Screen from Safari share menu. Android: use the browser install option if available.')}</p></details>}
 <p className="notice">{t('Dosyalar varsayılan olarak geçicidir. OCR kaynakları ilk kullanımda internet gerektirebilir. Harici Claude ve paylaşım işlemleri sizin seçiminizle başlatılır.','Files are temporary by default. OCR resources may require internet on first use. External Claude and sharing actions are initiated by you.')}</p></section>
}
