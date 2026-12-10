import {useTemporaryWork,confirmDiscard} from '../services/temporary-work'
import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {CardCorners} from './CardCorners'
import {fullQuad} from '../services/card-geometry'
import {canAppend,combinedText,createPage,documentLimits,editText,movePage,prepareDocument,type DocumentPage,type DocumentFilter,type TextAction} from '../services/document-session'
import {ocr,ocrReady,prepareOcr,type OcrLanguage} from '../services/ocr'
import {deliver} from '../services/file-contract'
import type {Translate} from '../i18n'
const DocumentPdfExport=lazy(()=>import('./PdfTools').then(m=>({default:m.DocumentPdfExport})))
function Preview({file,t}:{file:File;t:Translate}){
 const [url,setUrl]=useState('')
 useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u)},[file])
 return url?<img className="utility-preview" src={url} alt={t('Sayfa önizlemesi','Page preview')}/>:null
}
export function DocumentTools({t,initial,onContact,onBack}:{t:Translate;initial:string;onContact?:(text:string)=>void;onBack:()=>void}){
 const [pdfOpen,setPdfOpen]=useState(false)
 const [pages,setPages]=useState<DocumentPage[]>([]),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(''),[language,setLanguage]=useState<OcrLanguage>('tur+eng'),[sourceUrl,setSourceUrl]=useState(''),[find,setFind]=useState(''),[replacement,setReplacement]=useState('')
 const [textDelivered,setTextDelivered]=useState<DocumentPage[]>(),[imageDelivered,setImageDelivered]=useState<DocumentPage[]>()
 const hasText=pages.some(p=>p.edited.trim())
 const needsText=hasText&&textDelivered!==pages
 const needsImage=(initial!=='text-ocr'||!hasText)&&imageDelivered!==pages
 useTemporaryWork(busy||pages.length>0&&(needsText||needsImage))
 const controller=useRef<AbortController|undefined>(undefined),picker=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null)
 const active=pages.find(p=>p.id===selected)
 useEffect(()=>()=>controller.current?.abort(),[])
 useEffect(()=>{if(!active?.preview){setSourceUrl('');return}const u=URL.createObjectURL(active.preview);setSourceUrl(u);return()=>URL.revokeObjectURL(u)},[active?.preview])
 function patch(id:string,changes:Partial<DocumentPage>){setPages(old=>old.map(p=>p.id===id?{...p,...changes}:p))}
 function change(changes:Partial<DocumentPage>){if(active)patch(active.id,{...changes,processed:undefined,width:undefined,height:undefined,status:'pending'})}
 async function job(task:(signal:AbortSignal)=>Promise<void>){
  if(controller.current)return
  const run=new AbortController();controller.current=run;setBusy(true);setError('');setStatus('')
  try{await task(run.signal);run.signal.throwIfAborted()}
  catch{if(!run.signal.aborted)setError(t('İşlem tamamlanamadı. Dosyayı, kaynakları ve ayarları kontrol edin.','Processing failed. Check the file, resources and settings.'))}
  finally{if(controller.current===run){controller.current=undefined;setBusy(false)}}
 }
 function add(files:File[]){void job(async signal=>{
  const next=[...pages];let failed=0
  for(const file of files){signal.throwIfAborted();if(!canAppend(next,file)){failed++;continue}
   try{const page=await createPage(file,signal);next.push(page);setPages([...next]);setSelected(page.id)}catch{if(signal.aborted)throw signal.reason;failed++}
  }
  setStatus(t('Sayfalar eklendi','Pages added')+': '+(next.length-pages.length));if(failed)setError(t('Eklenemeyen dosya (biçim, boyut veya 20 sayfa / 80 MiB sınırı)','Files not added (format, size or 20 pages / 80 MiB limit)')+': '+failed)
 })}
 function scan(items:DocumentPage[],read:boolean,openPdf=false){if(read&&items.some(p=>p.edited!==p.raw)&&!window.confirm(t('Düzenlenen metin yeniden okuma ile değiştirilsin mi?','Replace edited text with new recognition?')))return;void job(async signal=>{
  if(read&&!await ocrReady()){if(!navigator.onLine)throw Error('offline');setStatus(t('OCR kaynakları hazırlanıyor…','Preparing OCR resources…'));await prepareOcr((done,total)=>{if(!signal.aborted)setStatus(done+'/'+total)});signal.throwIfAborted()}
  let failed=0,preparedBytes=pages.reduce((n,p)=>n+(p.processed?.size??0),0)
  for(const [index,p] of items.entries()){
   signal.throwIfAborted();setStatus(t('Sayfa işleniyor','Processing page')+' '+(index+1)+'/'+items.length)
   try{const result=p.processed?{processed:p.processed,width:p.width,height:p.height}:await prepareDocument(p,signal);signal.throwIfAborted();const nextBytes=preparedBytes-(p.processed?.size??0)+result.processed.size;if(nextBytes>documentLimits.preparedBytes)throw Error('prepared limit');preparedBytes=nextBytes;patch(p.id,result)
    if(read){const resultText=await ocr.recognize(result.processed,language,value=>{if(!signal.aborted)setStatus((index+1)+'/'+items.length+' · '+Math.round(value*100)+'%')},signal,undefined,'document');signal.throwIfAborted();patch(p.id,{raw:resultText.text,edited:resultText.text,status:'ready'})}
   }catch{if(signal.aborted)throw signal.reason;failed++;patch(p.id,{status:'error'})}
  }
  setStatus(t('Tamamlanan','Completed')+': '+(items.length-failed)+' / '+items.length);if(failed)setError(t('Hatalı sayfa','Failed pages')+': '+failed);else if(openPdf)setPdfOpen(true)
 })}
 async function output(file:File,share=false,all=false){try{const result=await deliver(file,share);if(result!=='cancelled'&&(all||pages.length===1)){if(file.type==='text/plain')setTextDelivered(pages);else setImageDelivered(pages)};setStatus(result==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):result==='shared'?t('Sistem paylaşımı tamamlandı.','System sharing completed.'):t('İndirme başlatıldı.','Download started.'))}catch{setError(t('Dosya teslim edilemedi.','Could not deliver file.'))}}
 const txt=(value:string)=>new File([value],'document.txt',{type:'text/plain'})
 async function copy(value:string){try{await navigator.clipboard.writeText(value);setStatus(t('Kopyalandı.','Copied.'))}catch{setError(t('Metni elle seçip kopyalayın.','Select and copy the text manually.'))}}
 const filters:[DocumentFilter,string][]=[['original',t('Orijinal','Original')],['auto',t('Otomatik iyileştirme','Auto enhance')],['gray',t('Gri tonlama','Grayscale')],['bw',t('Siyah-beyaz','Black and white')],['contrast',t('Yüksek kontrast','High contrast')],['color',t('Renkli belge','Color document')]]
 const actions:[TextAction,string][]=[['spaces',t('Boşlukları temizle','Clean spaces')],['blank',t('Boş satırları azalt','Reduce blank lines')],['join',t('Satırları birleştir','Join lines')],['paragraph',t('Paragrafları düzenle','Format paragraphs')],['trim',t('Kenarlardaki boşlukları kaldır','Trim')]]
 const ocrControls=active?<>
   <label>{t('OCR dili','OCR language')}<select disabled={busy} value={language} onChange={e=>setLanguage(e.target.value as OcrLanguage)}><option value="tur+eng">Türkçe + English</option><option value="tur">Türkçe</option><option value="eng">English</option></select></label>
   <div className="actions"><button className="primary" disabled={busy} onClick={()=>scan([active],true)}>{t('Metni çıkar / yeniden tara','Extract text / rescan')}</button><button disabled={busy} onClick={()=>scan(pages,true)}>{t('Tüm sayfaları oku','Recognize all pages')}</button></div>
   <p>{t('El yazısı, formüller ve tablolar eksik veya hatalı okunabilir.','Handwriting, formulas and tables may be incomplete or inaccurate.')}</p>
   {active.status==='ready'&&!active.raw.trim()&&<p className="notice">{t('Okunabilir metin bulunamadı; başka bir filtre veya görsel deneyin.','No readable text was found; try another filter or image.')}</p>}
   <label>{t('Düzenlenebilir metin','Editable text')}<textarea rows={8} disabled={busy} value={active.edited} onChange={e=>patch(active.id,{edited:e.target.value})}/></label><p>{Array.from(active.edited).length} {t('karakter','characters')} · {active.edited.trim()?active.edited.trim().split(/\s+/).length:0} {t('kelime','words')}</p>
   <fieldset disabled={busy} className="screen-flow"><div className="actions">{actions.map(([key,label])=><button key={key} onClick={()=>patch(active.id,{edited:editText(active.edited,key)})}>{label}</button>)}<button onClick={()=>patch(active.id,{edited:active.raw})}>{t('Ham OCR metnine dön','Restore raw OCR text')}</button></div>
   <label>{t('Bul','Find')}<input value={find} onChange={e=>setFind(e.target.value)}/></label><label>{t('Değiştir','Replace')}<input value={replacement} onChange={e=>setReplacement(e.target.value)}/></label><button disabled={!find} onClick={()=>patch(active.id,{edited:active.edited.replaceAll(find,replacement)})}>{t('Tümünü değiştir','Replace all')}</button>
   <div className="actions"><button onClick={()=>void copy(active.edited)}>{t('Kopyala','Copy')}</button><button onClick={()=>void output(txt(active.edited))}>{t('TXT indir','Download TXT')}</button>{onContact&&<button disabled={!active.edited.trim()} onClick={()=>{if(window.confirm(t('Belge oturumundan çıkıp kişi taslağı oluşturulsun mu?','Leave the document session and create a contact draft?')))onContact(active.edited)}}>{t('Kişi oluştur','Create contact')}</button>}</div></fieldset>
 </>:null
 return <section className="screen-flow image-tools">
  <div className="page-heading"><div><h1>{initial==='text-ocr'?t('Görselden metin çıkar','Extract text from image'):initial==='multi-document'?t('Çok sayfalı belge tara','Scan multiple pages'):t('Belge tara','Document scanner')}</h1><p>{t('Geçici oturum; sayfadan ayrılınca veriler kaybolur. Dosyalar cihazda işlenir.','Temporary session; leaving this screen discards it. Files are processed on device.')}</p></div><button disabled={busy} onClick={onBack}>{onContact?t('Görsel araçları','Image tools'):t('Belge araçları','Document tools')}</button></div>
  <div className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy)add(Array.from(e.dataTransfer.files))}}>
   <input ref={picker} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label={t('Belge dosyaları','Document files')} onChange={e=>{add(Array.from(e.target.files??[]));e.target.value=''}}/>
   <input ref={camera} type="file" hidden accept="image/*" capture="environment" onChange={e=>{add(Array.from(e.target.files??[]));e.target.value=''}}/>
   <div className="actions"><button disabled={busy} onClick={()=>picker.current?.click()}>{t('Sayfa ekle','Add pages')}</button><button disabled={busy} onClick={()=>camera.current?.click()}>{t('Kamera','Camera')}</button><button disabled={busy} onClick={()=>void import('../services/demo-file').then(m=>m.demoImage('text')).then(f=>add([f])).catch(()=>setError(t('Örnek oluşturulamadı.','Could not create sample.')))}>{t('Örnek belge kullan','Use sample document')}</button><button disabled={busy||!pages.length} onClick={()=>{if(confirmDiscard(t)){setPages([]);setSelected('');setStatus('');setError('')}}}>{t('Oturumu temizle','Clear session')}</button></div>
  </div>
  {busy&&<button onClick={()=>{controller.current?.abort();setStatus(t('İşlem iptal edildi.','Processing cancelled.'))}}>{t('İptal','Cancel')}</button>}
  {status&&<p role="status">{status}</p>}{error&&<p role="alert" className="notice">{error}</p>}
  <p>{pages.length}/20 {t('sayfa','pages')} · {pages.filter(p=>p.status==='ready').length} {t('okundu','recognized')} · {pages.filter(p=>p.status==='error').length} {t('hatalı','failed')}</p>
  <div className="actions">{pages.map((p,i)=><button disabled={busy} key={p.id} aria-pressed={selected===p.id} onClick={()=>setSelected(p.id)}>{i+1} · {p.source.name}</button>)}</div>
  {!onContact&&pages.length>0&&initial!=='text-ocr'&&<div className="notice"><strong>{t('1. Sayfaları kontrol edin','1. Review pages')}</strong><p>{t('Köşeleri ve yönü düzeltin, sıralamayı kontrol edin. Ardından tüm sayfaları PDF olarak hazırlayın.','Check corners, orientation and order, then prepare all pages as a PDF.')}</p></div>}
  {active&&<div className="panel screen-flow">
   <div className="actions"><button disabled={busy} onClick={()=>setPages(old=>movePage(old,old.findIndex(p=>p.id===active.id),-1))}>{t('Öne','Move up')}</button><button disabled={busy} onClick={()=>setPages(old=>movePage(old,old.findIndex(p=>p.id===active.id),1))}>{t('Arkaya','Move down')}</button><button disabled={busy} onClick={()=>{const next=pages.filter(p=>p.id!==active.id);setPages(next);setSelected(next[0]?.id??'')}}>{t('Sayfayı sil','Remove page')}</button></div>
   <p>{t('Önerilen sınırları kontrol edin; algılama kesin değildir.','Review suggested boundaries; detection is not guaranteed.')}</p>
   <fieldset disabled={busy} className="screen-flow">{sourceUrl&&<CardCorners url={sourceUrl} quad={active.quad} t={t} change={quad=>change({quad})}/>}
   <div className="actions"><button onClick={()=>change({quad:fullQuad(),rotation:0,filter:'original'})}>{t('Orijinale dön','Reset image')}</button><button onClick={()=>change({rotation:((active.rotation+90)%360) as DocumentPage['rotation']})}>{t('90° döndür','Rotate 90°')}</button></div>
   <label>{t('Filtre','Filter')}<select value={active.filter} onChange={e=>change({filter:e.target.value as DocumentFilter})}>{filters.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
   <button onClick={()=>scan([active],false)}>{t('Sayfayı onayla / önizle','Confirm / preview page')}</button></fieldset>
   {active.status==='pending'&&active.raw&&<p className="notice">{t('Görsel değişti; görünen metin önceki OCR sonucudur.','Image changed; displayed text is from the previous OCR result.')}</p>}
   {active.processed&&<><Preview file={active.processed} t={t}/><p data-testid="document-dimensions">{active.width} × {active.height}</p><div className="actions"><button disabled={busy} onClick={()=>void output(active.processed!)}>{t('Görseli indir','Download image')}</button>{typeof navigator.share==='function'&&<button disabled={busy} onClick={()=>void output(active.processed!,true)}>{t('Görseli paylaş','Share image')}</button>}</div></>}
   {!onContact&&initial!=='text-ocr'?<details className="doc-ocr-details" open={!!active.raw}><summary>{t('İsteğe bağlı: Metni çıkar','Optional: extract text')}</summary><div className="screen-flow">{ocrControls}</div></details>:ocrControls}

  </div>}
  {pages.length>0&&<div className="panel screen-flow">{onContact?<><button disabled={busy} onClick={()=>scan(pages,false)}>{t('Tüm sayfaları PDF için onayla','Confirm all pages for PDF')}</button><button disabled={busy||pages.some(p=>!p.processed)} onClick={()=>setPdfOpen(v=>!v)}>{t('Belgeden PDF oluştur','Create PDF from document')}</button></>:<><h2>{t('2. PDF oluştur','2. Create a PDF')}</h2><p>{t('Her sayfanın sınır ve yönünü kontrol ettikten sonra tüm sayfaları sırayla hazırlayın.','After checking each page, prepare all pages in order.')}</p><button className="primary" disabled={busy} onClick={()=>scan(pages,false,true)}>{t('Tüm sayfaları PDF için hazırla','Prepare all pages for PDF')}</button></>}{pdfOpen&&!busy&&pages.every(p=>p.processed)&&<Suspense fallback={<p>{t('Yükleniyor…','Loading…')}</p>}><DocumentPdfExport t={t} files={pages.map(p=>p.processed!)} onDelivered={()=>setImageDelivered(pages)}/></Suspense>}</div>}
  {pages.length>0&&(!!onContact||hasText||initial==='text-ocr')&&<div className="actions"><button disabled={busy} onClick={()=>void output(txt(combinedText(pages)),false,true)}>{t('Birleşik TXT indir','Download combined TXT')}</button><button disabled={busy} onClick={()=>void copy(combinedText(pages))}>{t('Birleşik metni kopyala','Copy combined text')}</button>{typeof navigator.share==='function'&&<button disabled={busy} onClick={()=>void output(txt(combinedText(pages)),true,true)}>{t('Metni paylaş','Share text')}</button>}</div>}
 </section>
}
