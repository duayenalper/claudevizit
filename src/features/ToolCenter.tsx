import {useEffect,useRef,useState} from 'react'
import {FileText,Image,ScanLine,Layers,Workflow,ContactRound,GraduationCap,Search,Star,Keyboard} from 'lucide-react'
import {QuickCardWidget,QUICK_CARD_DRAFT_KEY} from './QuickCardWidget'
import type {PersonalCard} from '../services/my-card-contract'
type T=(tr:string,en:string)=>string
const groups=[
 ['Kartvizit ve kişiler','Cards and contacts',ContactRound,[
 ['scan','Kartvizit tara','Scan business card','qr'],
 ['archive','Kartvizitler','Cards','excel csv vcf'],
 ['my-card','Kartvizitim','My Card','digital qr'],
 ['bridge','Rehber','Contacts','vcf'],
 ['settings','Ayarlar ve yedekleme','Settings and backup','backup json vault kasa']
 ]],
 ['Görsel araçları','Image tools',Image,[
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
 ['PDF araçları','PDF tools',FileText,[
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
 ['Belge tarama ve metin','Document scanning & text',ScanLine,[
 ['document','Belge tara','Document scanner','kamera scan'],
 ['multi-document','Çok sayfalı belge tara','Scan multiple pages','scan'],
 ['text-ocr','Görselden metin çıkar','Extract text from image','ocr metin yazı'],
 ['prepare-document','Evrak hazırla','Prepare document','başvuru']
 ]],
 ['Eğitim materyalleri','Educational materials',GraduationCap,[
 ['education','Eğitim materyali hazırlama','Educational material preparation','soru duayen pdf cevap']
 ]],
 ['Toplu işlemler','Batch operations',Layers,[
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
 ['Hazır iş akışları','Ready-made workflows',Workflow,[
 ['workflow','İş Akışları','Workflows','şablon preset'],
 ['workflow-web','Web sitesi görselleri','Website images','webp'],
 ['workflow-commerce','E-ticaret ürün görselleri','Product images',''],
 ['workflow-privacy','Güvenli fotoğraf paylaşımı','Private photo sharing',''],
 ['workflow-application','Başvuru evrakı','Application documents',''],
 ['workflow-text','Belgeden metin çıkarma','Document text extraction','ocr'],
 ['workflow-pdf-privacy','PDF metadata iş akışı','PDF metadata workflow','']
 ]]
] as const
const entries=groups.flatMap(([tr,en,Icon,items])=>items.map(([id,title,english,keywords])=>({id,title,english,keywords,tr,en,Icon,accent:Icon===FileText?'coral':Icon===ScanLine?'jade':undefined})))
const bentoIds=['target','pdf-create','text-ocr','batch-compress','workflow'] as const
const standard=new Set(['scan','target','pdf-create','text-ocr','document','pdf-merge','pdf-split','pdf-compress','convert','resize','compress','pdf-text','pdf-render','multi-document','pdf-edit','archive','my-card','bridge','settings','education','prepare-document'])
const normalize=(s:string)=>s.toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i')
function load(key:string):string[]{try{const value:unknown=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(value)?value.filter((id):id is string=>typeof id==='string'&&entries.some(e=>e.id===id)).slice(0,entries.length):[]}catch{return []}}
function save(key:string,value:string[]){try{localStorage.setItem(key,JSON.stringify(value))}catch{/* optional preferences */}}
export function ToolCenter({t,open,home=false,ocrStatus,prepareOcr,ocrLoading}:{t:T;open:(id:string)=>void;home?:boolean;ocrStatus:string;prepareOcr:()=>void;ocrLoading:boolean}){
 const [query,setQuery]=useState(''),[group,setGroup]=useState(''),[favorites,setFavorites]=useState(()=>load('claudevizit-tool-favorites')),[recent,setRecent]=useState(()=>load('claudevizit-tool-recent'))
 const [advanced,setAdvanced]=useState(false)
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
 const tile=(e:typeof entries[number])=><article className="tool-tile" key={e.id} data-accent={e.accent}><button className="tool-open" onClick={()=>select(e.id)}><e.Icon/><span><strong>{t(e.title,e.english)}</strong><small>{t(e.tr,e.en)}</small></span></button><button className="tool-star" aria-label={t('Favori araç: ','Favorite tool: ')+t(e.title,e.english)} aria-pressed={favorites.includes(e.id)} onClick={()=>toggle(e.id)}><Star fill={favorites.includes(e.id)?'currentColor':'none'} size={18}/></button></article>
 const subset=(ids:readonly string[])=>ids.flatMap(id=>entries.filter(e=>e.id===id))
 const filtered=entries.filter(e=>(!group||group===e.tr)&&(query.trim()||advanced!==standard.has(e.id))&&normalize(query).split(/\s+/).every(word=>normalize([e.title,e.english,e.keywords,e.tr,e.en].join(' ')).includes(word)))
 return <section className="tool-center">
 <h1>{home?t('Bugün ne yapmak istiyorsunuz?','What would you like to do today?'):t('Araçlar','Tools')}</h1>
 {home&&!query.trim()&&<>
  <div className="home-bento-hero">
   <div className="home-bento-copy">
    <p className="home-bento-kicker">{t('Dijital Kimliğin ve Belge Stüdyon — Tamamen Cihazında','Your digital identity and document studio — entirely on-device')}</p>
    <div className="home-bento-cta daily-actions">
     <button type="button" className="primary daily-primary" aria-label={t('Kartvizit tara Kamerayla çek veya fotoğraf seç.','Scan business card Take or choose a photo.')} onClick={()=>select('scan')}><ScanLine/><span><strong>{t('Kartvizit Tara','Scan business card')}</strong><small>{t('Kamerayla çek veya fotoğraf seç.','Take or choose a photo.')}</small></span></button>
     <button type="button" className="soft" onClick={()=>searchRef.current?.focus()}><Keyboard/><span><strong>{t('Hızlı Araç Aç','Open quick tool')}</strong><small>Cmd/Ctrl+K</small></span></button>
    </div>
    <label className="tool-search home-bento-search"><Search size={20}/><input ref={searchRef} type="search" aria-label={t('Araç ara','Search tools')} placeholder={t('Tüm araçlarda ara','Search all tools')} value={query} onChange={e=>{setQuery(e.target.value);setGroup('')}}/></label>
   </div>
   <QuickCardWidget t={t} onCustomize={customize}/>
  </div>
  <div className="home-bento-grid" aria-label={t('Sık kullanılan araçlar','Popular tools')}>
   {subset(bentoIds).map(e=><button key={e.id} type="button" className={'home-bento-card'+(e.id==='workflow'?' home-bento-spotlight':'')} onClick={()=>select(e.id)}><e.Icon/><span><strong>{e.id==='target'?t('Fotoğraf Küçült','Shrink photo'):e.id==='pdf-create'?t('Görselden PDF','Images to PDF'):e.id==='text-ocr'?t('OCR Metin Çıkar','Extract OCR text'):e.id==='batch-compress'?t('Toplu İşlem','Batch processing'):t('Hazır İş Akışları','Ready-made workflows')}</strong><small>{t(e.tr,e.en)}</small></span></button>)}
   <button type="button" className="home-bento-card" onClick={()=>open('tools')}><Layers/><span><strong>{t('Tüm araçları keşfet','Explore all tools')}</strong><small>{t('47 araçlık katalog','Full tool catalog')}</small></span></button>
  </div>
 </>}
 {!(home&&!query.trim())&&<label className="tool-search"><Search size={20}/><input ref={searchRef} type="search" aria-label={t('Araç ara','Search tools')} placeholder={t('Tüm araçlarda ara','Search all tools')} value={query} onChange={e=>{setQuery(e.target.value);setGroup('')}}/></label>}
 {!home&&<div className="mode-switch" role="group" aria-label={t('Araç görünümü','Tool view')}><button aria-pressed={!advanced} onClick={()=>{setAdvanced(false);setGroup('')}}>{t('Standart','Standard')}</button><button aria-pressed={advanced} onClick={()=>{setAdvanced(true);setGroup('')}}>{t('Gelişmiş','Advanced')}</button></div>}
 {!home&&!query.trim()&&<>{favorites.length>0&&<details className="panel"><summary>{t('Favori araçlar','Favorite tools')}</summary><div className="tool-grid">{subset(favorites).map(tile)}</div></details>}{recent.length>0&&<details className="panel"><summary>{t('Son kullanılanlar','Recently used')}</summary><div className="tool-grid">{subset(recent).map(tile)}</div></details>}</>}
 {(!home||query.trim())&&<><label className="tool-category">{t('Kategori','Category')}<select value={group} onChange={e=>setGroup(e.target.value)}><option value="">{t('Tüm araçlar','All tools')}</option>{groups.filter(([tr])=>entries.some(e=>e.tr===tr&&(query.trim()||advanced!==standard.has(e.id)))).map(([tr,en])=><option key={tr} value={tr}>{t(tr,en)}</option>)}</select></label>
 {filtered.length===0&&<p role="status">{t('Eşleşen araç bulunamadı.','No matching tools.')}</p>}
 {groups.map(([tr,en])=>{const rows=filtered.filter(e=>e.tr===tr);return rows.length>0&&<details className="panel tool-category-panel" key={tr} open={!!query.trim()||!!group||!advanced}><summary>{t(tr,en)}</summary><div className="tool-grid">{rows.map(tile)}</div></details>})}</>}
 {!home&&<details className="panel"><summary>{t('Çevrimdışı kullanım ve yardım','Offline resources and help')}</summary><p role="status">{ocrStatus}</p><button disabled={ocrLoading} onClick={prepareOcr}>{t('OCR kaynaklarını hazırla','Prepare OCR resources')}</button><p>{t('PDF kaynakları ayrıca hazırlanabilir. Uygulama önbelleği etkin olmalıdır.','PDF resources can be prepared separately. The app cache must be active.')}</p><div className="actions"><button disabled={pdfBusy} onClick={()=>void pdfCheck(false)}>{t('PDF durumunu kontrol et','Check PDF readiness')}</button><button disabled={pdfBusy} onClick={()=>void pdfCheck(true)}>{t('PDF kaynaklarını hazırla','Prepare PDF resources')}</button></div><p role="status">{pdf==='ready'?t('PDF kaynakları hazır.','PDF resources ready.'):pdf==='missing'?t('PDF kaynakları eksik.','PDF resources missing.'):pdf==='failed'?t('PDF hazırlığı doğrulanamadı. Yeniden deneyin.','PDF preparation could not be verified. Retry.'):pdf}</p><p>{t('iPhone: Safari paylaşım menüsünden Ana Ekrana Ekle. Android: tarayıcı menüsünden kurulum seçeneğini kullanın (varsa).','iPhone: Add to Home Screen from Safari share menu. Android: use the browser install option if available.')}</p></details>}
 {home&&!query.trim()&&<p className="home-offline-pill" role="status">{ocrStatus}</p>}
 <p className="notice">{t('Dosyalar varsayılan olarak geçicidir. OCR kaynakları ilk kullanımda internet gerektirebilir. Harici Claude ve paylaşım işlemleri sizin seçiminizle başlatılır.','Files are temporary by default. OCR resources may require internet on first use. External Claude and sharing actions are initiated by you.')}</p></section>
}
