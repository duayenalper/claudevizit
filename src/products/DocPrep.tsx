import {lazy,Suspense,useEffect,useState} from 'react'
import {ArrowUpRight,ScanLine,Files,FilePlus,FileMinus,FileText,FileDown,RotateCw,Image,FileCheck} from 'lucide-react'
import type {Translate} from '../i18n'
import {confirmDiscard} from '../services/temporary-work'
import type {PdfMode} from '../features/PdfTools'
const DocumentTools=lazy(()=>import('../features/DocumentTools').then(m=>({default:m.DocumentTools})))
const PdfTools=lazy(()=>import('../features/PdfTools').then(m=>({default:m.PdfTools})))
const PrivacyTools=lazy(()=>import('../features/PrivacyTools').then(m=>({default:m.PrivacyTools})))
type Mode='document'|'text-ocr'|'two-sided'|PdfMode
const tools=[
 ['document',ScanLine,'Belge tara','Scan document','Kırp, döndür, sayfaları sırala ve PDF hazırla.','Crop, rotate, reorder and create a PDF.'],
 ['pdf-create',FilePlus,'Fotoğraflardan PDF','Images to PDF','Görselleri tek PDF dosyasına dönüştür.','Turn images into a single PDF.'],
 ['pdf-merge',Files,'PDF birleştir','Merge PDFs','Birden fazla PDF dosyasını birleştir.','Combine multiple PDF files.'],
 ['pdf-split',FileMinus,'PDF ayır','Split PDF','İhtiyacın olan sayfaları ayrı kaydet.','Save only the pages you need.'],
 ['pdf-edit',RotateCw,'Sayfaları düzenle','Edit pages','Sayfa sırasını ve yönünü değiştir.','Change page order and orientation.'],
 ['pdf-compress',FileDown,'Taranmış PDF küçült','Reduce scanned PDF size','Fotoğraf tabanlı PDF’ler için; metin ve bağlantılar kaybolur.','For image-based PDFs; text and links are lost.'],
 ['text-ocr',FileText,'Görselden metin','Image to text','Fotoğrafı yerel OCR ile okunabilir metne çevir.','Read text from an image using local OCR.'],
 ['pdf-text',FileText,'PDF’den metin','PDF to text','Metin katmanını oku veya OCR kullan.','Read the text layer or use OCR.'],
 ['pdf-render',Image,'PDF’den görsel','PDF to image','Sayfaları JPEG, PNG veya WebP olarak al.','Export pages as JPEG, PNG or WebP.'],
 ['two-sided',FileCheck,'İki yüz tek belge','Two-sided document','Ön ve arka yüzü bir A4 belgesinde hazırla.','Combine front and back in one A4 document.'],
] as const
function current():Mode|undefined{
 const name=new URLSearchParams(location.search).get('mode')
 return tools.find(t=>t[0]===name)?.[0]
}
export default function DocPrep({t}:{t:Translate}){
 const [mode,setMode]=useState(current)
 function choose(next?:Mode){if(!confirmDiscard(t))return;const url=new URL(location.href);if(next)url.searchParams.set('mode',next);else url.searchParams.delete('mode');history.pushState(null,'',url);setMode(next);window.scrollTo(0,0)}
 useEffect(()=>{const pop=()=>{const next=current();if(next===mode)return;if(confirmDiscard(t)){setMode(next)}else{const url=new URL(location.href);if(mode)url.searchParams.set('mode',mode);else url.searchParams.delete('mode');history.pushState(null,'',url)}};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop)},[mode,t])
 if(mode)return <Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p>}>{mode==='document'||mode==='text-ocr'?<DocumentTools key={mode} t={t} initial={mode} onBack={()=>choose()}/>:mode==='two-sided'?<PrivacyTools key={mode} t={t} mode={mode} onBack={()=>choose()}/>:<PdfTools key={mode} standalone t={t} mode={mode} onBack={()=>choose()}/>}</Suspense>
 return <div className="product-flow"><section className="product-section-intro"><span className="product-eyebrow">DOCPREP</span><h1>{t('Belge ve PDF hazırla','Prepare documents and PDFs')}</h1><p>{t('Yapmak istediğin işlemi seç. Dosyaların cihazında kalır.','Choose an operation. Your files stay on your device.')}</p></section><div className="doc-tool-grid">{tools.map(([id,Icon,tr,en,descTr,descEn])=><button key={id} className="doc-tool" onClick={()=>choose(id)}><span className="doc-symbol"><Icon size={24}/></span><span><strong>{t(tr,en)}</strong><small>{t(descTr,descEn)}</small></span><ArrowUpRight size={18}/></button>)}</div></div>
}
