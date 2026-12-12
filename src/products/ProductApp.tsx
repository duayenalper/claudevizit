import {lazy,Suspense,useEffect,useState} from 'react'
import {ArrowLeft,ArrowUpRight,ContactRound,FileText,ListChecks,Globe,Images,LockKeyhole,Moon,Sun} from 'lucide-react'
import {registerSW} from 'virtual:pwa-register'
import {loadSettings,type Settings,type Translate} from '../i18n'
const ImageBatch=lazy(()=>import('./ImageBatch'))
const DocPrep=lazy(()=>import('./DocPrep'))
const QuestionPrep=lazy(()=>import('./QuestionPrep'))
type Product='hub'|'imagebatch'|'docprep'|'questionprep'
const base=import.meta.env.BASE_URL
const items=[
 {id:'cards',name:'Duayen Cards',icon:ContactRound,tag:['KARTVİZİT','CONTACTS'],title:['Tanış. Kaydet. Paylaş.','Meet. Save. Share.'],description:['Dijital kartvizitini göster ve tanıştığın kişileri tek yerde topla.','Show your digital card and keep new contacts in one place.'],features:['QR · VCF · OCR','QR · VCF · OCR']},
 {id:'imagebatch',name:'ImageBatch',icon:Images,tag:['GÖRSEL','IMAGES'],title:['Görselleri topluca hazırla.','Prepare images in batches.'],description:['Boyutlandır, sıkıştır ve format değiştir. Tek seferde ZIP indir.','Resize, compress and convert. Download everything as a ZIP.'],features:['WebP · JPEG · PNG','WebP · JPEG · PNG']},
 {id:'docprep',name:'DocPrep',icon:FileText,tag:['BELGE','DOCUMENTS'],title:['Belgelerini hazırla.','Prepare your documents.'],description:['Belge tara, PDF düzenle ve görsel ya da PDF’den metin çıkar.','Scan documents, edit PDFs and extract text from images or PDFs.'],features:['PDF · OCR · TXT','PDF · OCR · TXT']},
 {id:'questionprep',name:'QuestionPrep',icon:ListChecks,tag:['TEST','TESTS'],title:['PDF’den test hazırla.','Prepare tests from PDF.'],description:['Soruları ve cevapları doğrula, DuayenPDF bankası oluştur.','Review questions and answers, then create a DuayenPDF bank.'],features:['PDF · OCR · ZIP','PDF · OCR · ZIP']}
] as const
function initialSettings():Settings{
 const s=loadSettings(),lang=new URLSearchParams(location.search).get('lang')
 return lang==='tr'||lang==='en'?{...s,language:lang}:s
}
export default function ProductApp({product}:{product:Product}){
 const [settings,setSettings]=useState(initialSettings)
 const t:Translate=(tr,en)=>settings.language==='tr'?tr:en
 const l=settings.language==='tr'?0:1
 useEffect(()=>{
  document.documentElement.lang=settings.language
  document.documentElement.dataset.theme=settings.theme
  try{localStorage.setItem('kartvizit-settings',JSON.stringify(settings))}catch{/* local storage may be unavailable */}
  const url=new URL(location.href)
  if(url.searchParams.has('lang')){url.searchParams.set('lang',settings.language);history.replaceState(null,'',url)}
 },[settings])
 useEffect(()=>{registerSW({immediate:true})},[])
 const active=items.find(i=>i.id===product)
 return <div className={'product-shell'+(product==='hub'?' is-hub':'')}>
  <header className="product-bar"><div className="product-brand">
   {product!=='hub'&&<a className="product-home-link" href={base} aria-label={t('Tüm uygulamalar','All apps')}><ArrowLeft size={22}/></a>}
   <a href={base} className="product-brand-name"><img className="product-logo" src={base+'icons/logo.svg'} alt="" width={26} height={26}/>{active?.name??'Duayen Tools'}</a>{product==='hub'&&<span className="product-brand-label">{t('Uygulamalar','Apps')}</span>}
  </div><div className="product-actions">
   <button className="icon-button" aria-label={t('Tema','Theme')} onClick={()=>setSettings(s=>({...s,theme:s.theme==='dark'?'light':s.theme==='light'?'system':'dark'}))}>{settings.theme==='dark'?<Sun/>:<Moon/>}</button>
   <button className="product-language" aria-label={t('Dil','Language')} onClick={()=>setSettings(s=>({...s,language:s.language==='tr'?'en':'tr'}))}><Globe size={18}/>{settings.language.toUpperCase()}</button>
  </div></header>
  <main className={'product-main '+(product==='hub'?'product-hub':'product-workspace')}>
   {product==='hub'?<>
    <section className="product-hero"><span className="product-eyebrow"><LockKeyhole size={16}/>{t('CİHAZINDA ÇALIŞIR','ON-DEVICE PROCESSING')}</span><h1>{t('Bugün ne yapmak istiyorsun?','What would you like to do today?')}</h1><p>{t('Günlük işleriniz için güçlü, gizlilik odaklı araçlar.','Powerful everyday tools. Private by design.')}</p></section>
    <section className="product-grid" aria-label={t('Uygulamalar','Applications')}>{items.map(({id,name,icon:Icon,tag,title,description,features})=><a key={id} className={'product-card product-'+id} href={base+id+'/'}><div className="product-card-top"><span className="product-symbol"><Icon size={34} strokeWidth={1.7}/></span><span className="product-tag">{tag[l]}</span></div><div><p className="product-name">{name}</p><h2>{title[l]}</h2><p className="product-description">{description[l]}</p></div><div className="product-card-bottom"><span>{features[l]}</span><span className="product-card-arrow"><ArrowUpRight size={23}/></span></div></a>)}</section>
    <aside className="product-trust"><LockKeyhole size={22}/><div><strong>{t('Dosyaların sana ait.','Your files belong to you.')}</strong><p>{t('Hesap yok. Otomatik dosya yükleme yok. İşlemler tarayıcında gerçekleşir.','No account. No automatic file uploads. Processing happens in your browser.')}</p></div></aside>
   </>:<Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p>}>{product==='imagebatch'?<ImageBatch t={t}/>:product==='questionprep'?<QuestionPrep t={t}/>:<DocPrep t={t}/>}</Suspense>}
  </main><footer className="product-footer"><span>{t('Yerel öncelikli araçlar','Local-first tools')} · Duayen Tools</span><a href={base+'privacy.html'}>{t('Gizlilik','Privacy')}</a><a href="https://github.com/duayenalper/duayen-tools" target="_blank" rel="noreferrer">GitHub</a></footer>
 </div>
}
