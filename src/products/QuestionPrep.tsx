import {useEffect,useMemo,useRef,useState} from 'react'
import {ScanLine,FileUp,ChevronLeft,ChevronRight,Download,Plus,Trash2,ArrowUp,ArrowDown,Eye,FileCheck} from 'lucide-react'
import type {Translate} from '../i18n'
import {inspectPdf,type PdfSource} from '../services/pdf-engine'
import {detectPdf,suggestions,letters,answerAllowed,normalizeRegion,type AnalysisPage} from '../services/question-bank/detection'
import {manualKeys,type KeyCandidate} from '../services/question-bank/answerKey'
import {cropBankRegion,exportQuestionBank,maxParts,renderBankPage,validateDraft} from '../services/question-bank/export'
import type {QuestionDraft,Region,Letter} from '../services/question-bank/types'
import {educationLimits} from '../services/education'
import {deliver} from '../services/file-contract'
import {formatBytes} from '../services/image-tools'
import {confirmDiscard,useTemporaryWork} from '../services/temporary-work'
import {movePage} from '../services/document-session'

type Box={x:number;y:number;w:number;h:number}
type Preview={id:string;signature:string;images:File[]}
const signature=(q:QuestionDraft)=>JSON.stringify(q.regions)
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const toBox=(a:{x:number;y:number},b:{x:number;y:number}):Box=>({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)})
const percent=(n:number)=>Math.round(n*1000)/10
function Image({file,alt}:{file:File;alt:string}){
 const [url,setUrl]=useState('')
 useEffect(()=>{const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u)},[file])
 return url?<img src={url} alt={alt}/>:null
}
async function samplePdf(){
 const {PDFDocument,StandardFonts}=await import('pdf-lib')
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica)
 const p=doc.addPage([595,842])
 const questions=[['1. What is 2 + 3?','A) 4   B) 5   C) 6   D) 7','2. What is 4 + 4?','A) 6   B) 7   C) 8   D) 9'],['3. What is 10 - 3?','A) 6   B) 7   C) 8   D) 9']]
 const draw=(page:typeof p,lines:string[])=>lines.forEach((line,i)=>page.drawText(line,{x:55,y:748-i*74,size:i%2===0?17:15,font}))
 draw(p,questions[0]);draw(doc.addPage([595,842]),questions[1])
 const key=doc.addPage([595,842]);key.drawText('Answer key',{x:55,y:760,size:22,font});key.drawText('1-B  2-C  3-B',{x:55,y:700,size:18,font})
 return new File([new Uint8Array(await doc.save())],'questionprep-sample.pdf',{type:'application/pdf'})
}
export default function QuestionPrep({t}:{t:Translate}){
 const [source,setSource]=useState<PdfSource>(),[title,setTitle]=useState(''),[bankId,setBankId]=useState(()=>crypto.randomUUID())
 const [page,setPage]=useState(0),[image,setImage]=useState<File>(),[url,setUrl]=useState(''),[zoom,setZoom]=useState(100),[drawing,setDrawing]=useState(true)
 const [analysis,setAnalysis]=useState<AnalysisPage[]>([]),[questions,setQuestions]=useState<QuestionDraft[]>([]),[keys,setKeys]=useState<KeyCandidate[]>([])
 const [selected,setSelected]=useState(''),[part,setPart]=useState(0),[box,setBox]=useState<Box>(),[dragBox,setDragBox]=useState<Box>()
 const [ocrScans,setOcrScans]=useState(true),[language,setLanguage]=useState<'tur+eng'|'tur'|'eng'>('tur+eng'),[keyText,setKeyText]=useState(''),[manualKey,setManualKey]=useState(false)
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState(''),[preview,setPreview]=useState<Preview>(),[trial,setTrial]=useState<Letter>()
 const [output,setOutput]=useState<File>(),[delivered,setDelivered]=useState<File>(),[ackGap,setAckGap]=useState(false)
 const picker=useRef<HTMLInputElement>(null),run=useRef<AbortController|undefined>(undefined),drag=useRef<{x:number;y:number}|undefined>(undefined);const mounted=useRef(true)
 const q=questions.find(q=>q.id===selected)
 const matches=useMemo(()=>suggestions(questions,keys),[questions,keys])
 const verified=questions.filter(q=>q.reviewed&&answerAllowed(q.answer,q.choiceCount)).length
 const unanswered=questions.filter(q=>!q.answer).length
 const missingKeys=useMemo(()=>keys.filter(k=>!questions.some(q=>q.sourceNumber===k.number&&(!k.test||q.sourceTest===k.test))).filter((k,i,a)=>a.findIndex(x=>x.number===k.number&&x.test===k.test)===i),[keys,questions])
 const unreviewedPages=analysis.filter(p=>p.issue||!p.isAnswerKey&&!p.regions.length)
 const ready=!!source&&!!title.trim()&&questions.length>0&&verified===questions.length&&(!missingKeys.length||ackGap)
 useTemporaryWork(busy||!!source&&(!output||delivered!==output))
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;run.current?.abort()}},[])
 useEffect(()=>{if(!image){setUrl('');return}const u=URL.createObjectURL(image);setUrl(u);return()=>URL.revokeObjectURL(u)},[image])
 function invalidate(){setOutput(undefined);setDelivered(undefined);setAckGap(false)}
 function changeQuestions(next:QuestionDraft[]){setQuestions(next);invalidate()}
 function edit(id:string,patch:Partial<QuestionDraft>){changeQuestions(questions.map(q=>q.id===id?{...q,...patch,reviewed:patch.reviewed??false}:q));setTrial(undefined)}
 function errorText(e:unknown){const code=e instanceof Error?e.message:'';return ({
  'pdf-size':t('PDF boş veya 50 MiB sınırını aşıyor.','PDF is empty or exceeds 50 MiB.'),
  'pdf-pages':t('PDF en fazla 100 sayfa içermelidir.','PDF must contain at most 100 pages.'),
  'question-limit':t('100 soru sınırı aşıldı. PDF’yi bölerek ayrı bankalar hazırlayın.','The 100-question limit was exceeded. Split the PDF into separate banks.'),
  'output-limit':t('ZIP 50 MiB sınırını aşıyor. Testi daha küçük bankalara bölün.','ZIP exceeds 50 MiB. Split the test into smaller banks.'),
  region:t('Kutu geçersiz. Sayfa içinde daha büyük bir bölge çizin.','Invalid box. Draw a larger region inside the page.'),
  review:t('Tüm soruları ve cevapları önce doğrulayın.','Verify every question and answer first.'),
 } as Record<string,string>)[code]??t('İşlem tamamlanamadı. Dosya, OCR kaynakları ve kutuları kontrol edin; manuel düzenlemeye devam edebilirsiniz.','Could not complete the operation. Check the PDF, OCR resources and boxes; manual editing remains available.')}
 async function job(work:(signal:AbortSignal)=>Promise<void>){
  if(run.current)return
  const controller=new AbortController();run.current=controller;setBusy(true);setError('');setStatus('')
  try{await work(controller.signal);controller.signal.throwIfAborted()}
  catch(e){if(mounted.current){if(controller.signal.aborted)setStatus(t('İptal edildi. Mevcut taslak korundu.','Cancelled. Existing draft retained.'));else setError(errorText(e))}}
  finally{if(run.current===controller)run.current=undefined;if(mounted.current)setBusy(false)}
 }
 async function load(file:File){
  if(source&&!confirmDiscard(t))return
  await job(async signal=>{
   const next=await inspectPdf(file,signal)
   const rendered=await renderBankPage(next,0,signal)
   signal.throwIfAborted()
   setSource(next);setTitle(file.name.replace(/\.pdf$/i,'').slice(0,150));setBankId(crypto.randomUUID());setPage(0);setImage(rendered.file)
   setAnalysis([]);setQuestions([]);setKeys([]);setManualKey(false);setKeyText('');setSelected('');setPart(0);setBox(undefined);setPreview(undefined);setTrial(undefined);invalidate()
   setStatus(t('PDF hazır. Otomatik öneri oluşturun ya da elle kutu çizin.','PDF ready. Generate suggestions or draw a box manually.'))
  })
 }
 async function moveTo(index:number,question?:QuestionDraft,regionIndex=0){
  if(!source||index<0||index>=source.count||busy)return
  const setSelection=()=>{setPage(index);setBox(question?question.regions[regionIndex]:undefined);setPart(regionIndex);if(question)setSelected(question.id)}
  if(index===page&&image){setSelection();return}
  await job(async signal=>{const next=await renderBankPage(source,index,signal);signal.throwIfAborted();setImage(next.file);setSelection()})
 }
 function selectQuestion(question:QuestionDraft,index=0){void moveTo(question.regions[index].page,question,index);setTrial(undefined)}
 async function auto(currentOnly=false){
  if(!source)return
  const affected=currentOnly?questions.filter(q=>q.regions.some(r=>r.page===page)):questions
  if(affected.length&&!confirm(t('Bu tarama ilgili mevcut soru taslaklarını değiştirecek. Devam edilsin mi?','This scan will replace the affected question drafts. Continue?')))return
  await job(async signal=>{
   const result=await detectPdf(source,signal,(done,total,method)=>setStatus((method==='ocr'?t('OCR ile taranıyor','OCR scanning'):t('PDF inceleniyor','Analyzing PDF'))+' '+done+'/'+total),language,currentOnly||ocrScans,currentOnly?page:undefined,currentOnly)
   signal.throwIfAborted()
   const remaining=currentOnly?questions.filter(q=>!affected.some(a=>a.id===q.id)):[]
   if(remaining.length+result.questions.length>educationLimits.questions)throw Error('question-limit')
   const next=(result.questions.length===0&&affected.length?questions:[...remaining,...result.questions.map(q=>({...q,section:q.sourceTest??t('Genel','General')}))]).sort((a,b)=>a.regions[0].page-b.regions[0].page)
   changeQuestions(!manualKey?next.map(q=>({...q,reviewed:false})):next);setAnalysis(old=>currentOnly?[...old.filter(p=>p.page!==page),...result.pages].sort((a,b)=>a.page-b.page):result.pages)
   if(!manualKey)setKeys(old=>currentOnly?[...old.filter(k=>k.page!==page+1),...result.keys]:result.keys)
   setSelected('');setBox(undefined);setPreview(undefined);setTrial(undefined)
   setStatus(result.questions.length?t('Soru önerileri oluşturuldu: ','Question suggestions created: ')+result.questions.length+t('. Her kutuyu ve cevabı kontrol edin.','. Review every box and answer.'):t('Soru bulunamadı. Mevcut taslaklar korundu. Elle kutu çizebilir veya OCR ile yeniden tarayabilirsiniz.','No questions found. Existing drafts were retained. Draw boxes manually or retry OCR.'))
  })
 }
 function point(e:React.PointerEvent<HTMLDivElement>){const r=e.currentTarget.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}}
 function regionFromBox():Region{if(!box||box.x+box.w>1.000000001||box.y+box.h>1.000000001)throw Error('region');return normalizeRegion({...box,page})}
 function addQuestion(){
  try{
   if(questions.length>=educationLimits.questions)throw Error('question-limit')
   const region=regionFromBox(),sourceNumber=questions.length?Math.max(...questions.map(q=>q.sourceNumber))+1:1
   const next:QuestionDraft={id:crypto.randomUUID(),regions:[region],sourceNumber,section:t('Genel','General'),choiceCount:5,answer:'',reviewed:false}
   changeQuestions([...questions,next]);setSelected(next.id);setPart(0);setBox(region);setPreview(undefined);setTrial(undefined);setError('')
  }catch(e){setError(errorText(e))}
 }
 function changeRegion(append=false){
  if(!q)return
  try{const region=regionFromBox();if(append&&q.regions.length>=maxParts)throw Error('region')
   const regions=append?[...q.regions,region]:q.regions.map((r,i)=>i===part?region:r)
   edit(q.id,{regions});if(append)setPart(regions.length-1);setPreview(undefined);setError('')
  }catch(e){setError(errorText(e))}
 }
 function removeQuestion(id:string){changeQuestions(questions.filter(q=>q.id!==id));if(selected===id){setSelected('');setBox(undefined);setPreview(undefined)}}
 async function showCrop(){
  if(!q||!source)return
  await job(async signal=>{
   const images:File[]=[];let total=0
   for(const region of q.regions){const sourceImage=region.page===page&&image?image:(await renderBankPage(source,region.page,signal)).file
    const result=await cropBankRegion(sourceImage,region,signal);total+=result.file.size;if(total>educationLimits.output)throw Error('output-limit');images.push(result.file)}
   signal.throwIfAborted();setPreview({id:q.id,signature:signature(q),images});setTrial(undefined)
  })
 }
 function useKey(){
  try{const next=manualKeys(keyText);if(!next.length){setError(t('Numaralı cevap bulunamadı. Örnek: 1-A, 2-C.','No numbered answers found. Example: 1-A, 2-C.'));return}setKeys(next);setManualKey(true);changeQuestions(questions.map(q=>({...q,reviewed:false})));setError('');setStatus(t('Manuel anahtar okundu; cevaplar henüz doğrulanmadı.','Manual key read; answers are not verified yet.'))}catch(e){setError(errorText(e))}
 }
 function applySuggestions(){changeQuestions(questions.map(q=>{const m=matches[q.id];return !q.answer&&m?.status==='found'&&answerAllowed(m.letter??'',q.choiceCount)?{...q,answer:m.letter as Letter,reviewed:false}:q}));setStatus(t('Eksik cevaplara öneriler uygulandı. Her soruyu doğrulayın.','Suggestions applied to missing answers. Verify each question.'))}
 async function createBank(){
  if(!source||!ready)return
  await job(async signal=>{
   questions.forEach(q=>validateDraft(q,source.count))
   const file=await exportQuestionBank(source,title,questions,signal,(done,total)=>setStatus(t('Paket hazırlanıyor','Preparing bank')+' '+done+'/'+total),bankId)
   signal.throwIfAborted();setOutput(file);setStatus(t('DuayenPDF uyumlu banka ZIP doğrulandı.','DuayenPDF compatible bank ZIP verified.'))
  })
 }
 const previewReady=!!q&&preview?.id===q.id&&preview.signature===signature(q)
 const canVerify=!!q&&previewReady&&Number.isSafeInteger(q.sourceNumber)&&q.sourceNumber>0&&q.sourceNumber<=9999&&!!q.section.trim()&&answerAllowed(q.answer,q.choiceCount)
 const visibleRegions=questions.flatMap(q=>q.regions.flatMap((r,i)=>r.page===page?[{q,r,i}]:[]))
 const analyzed=analysis.find(p=>p.page===page)
 return <div className="product-flow questionprep">
  <section className="product-section-intro"><span className="product-eyebrow">QUESTIONPREP</span><h1>{t('PDF’den test hazırla','Prepare a test from PDF')}</h1><p>{t('Otomatik soru ve cevap önerilerini incele, eksik kutuları elle çiz ve doğrulanmış DuayenPDF soru bankası oluştur.','Review suggested questions and answers, draw missing boxes and create a verified DuayenPDF bank.')}</p></section>
  <section className="product-panel"><div className="product-step"><span>1</span><h2>{t('PDF kaynağı','PDF source')}</h2></div>
   <input type="file" accept="application/pdf,.pdf" hidden ref={picker} aria-label={t('PDF dosyası','PDF file')} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void load(file)}}/>
   <div className="actions"><button className="primary" disabled={busy} onClick={()=>picker.current?.click()}><FileUp size={18}/>{t('PDF seç','Choose PDF')}</button><button disabled={busy} onClick={()=>void samplePdf().then(load).catch(e=>setError(errorText(e)))}>{t('Örnek test kullan','Use sample test')}</button>{source&&<span>{source.file.name} · {source.count} {t('sayfa','pages')} · {formatBytes(source.file.size)}</span>}</div>
   <p>{t('50 MiB / 100 sayfa, en fazla 100 soru. Dosya cihazınızda kalır; oturum geçicidir.','50 MiB / 100 pages, up to 100 questions. Files stay on device; the session is temporary.')}</p>
   {source&&<><label className="question-title">{t('Test adı','Test title')}<input value={title} maxLength={150} disabled={busy} onChange={e=>{setTitle(e.target.value);invalidate()}}/></label><div className="actions"><button className="primary" disabled={busy} onClick={()=>void auto()}><ScanLine size={18}/>{t('Tüm PDF’i otomatik tara','Detect entire PDF')}</button><label className="check"><input type="checkbox" disabled={busy} checked={ocrScans} onChange={e=>setOcrScans(e.target.checked)}/>{t('Taranmış sayfalarda OCR','OCR scanned pages')}</label><label>{t('OCR dili','OCR language')} <select disabled={busy} value={language} onChange={e=>setLanguage(e.target.value as typeof language)}><option value="tur+eng">TR + EN</option><option value="tur">TR</option><option value="eng">EN</option></select></label></div>
   {!!analysis.length&&<p>{t('İncelenen sayfa','Analyzed pages')}: {analysis.length}/{source.count} · {t('Elle kontrol edilmesi gereken sayfalar','Pages needing manual review')}: {unreviewedPages.length?unreviewedPages.map(p=>p.page+1).join(', '):'—'}</p>}
   <p>{t('Cevaplar yalnız PDF’de bulunan cevap anahtarından önerilir. Sistem soruları çözmez ve tahmin yürütmez.','Answers are suggested only from the PDF answer key. The system does not solve or guess answers.')}</p></>}
   {busy&&<button onClick={()=>run.current?.abort()}>{t('İptal','Cancel')}</button>}{status&&<p role="status">{status}</p>}{error&&<p role="alert" className="notice">{error}</p>}
  </section>
  {source&&<>
   <div className="question-workspace">
    <section className="product-panel question-page"><div className="product-step"><span>2</span><h2>{t('Sayfayı incele ve kutu çiz','Review page and draw boxes')}</h2></div>
     <div className="question-page-nav"><button className="icon-button" disabled={busy||page===0} onClick={()=>void moveTo(page-1)} aria-label={t('Önceki sayfa','Previous page')}><ChevronLeft/></button><label>{t('Sayfa','Page')} <select disabled={busy} value={page} onChange={e=>void moveTo(+e.target.value)}>{Array.from({length:source.count},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select> / {source.count}</label><button className="icon-button" disabled={busy||page===source.count-1} onClick={()=>void moveTo(page+1)} aria-label={t('Sonraki sayfa','Next page')}><ChevronRight/></button></div>
     <div className="actions"><button disabled={busy} onClick={()=>void auto(true)}>{t('Bu sayfayı OCR ile yeniden tara','Retry this page with OCR')}</button><label>{t('Yakınlaştır','Zoom')} <select value={zoom} onChange={e=>setZoom(+e.target.value)}><option value={100}>100%</option><option value={150}>150%</option><option value={200}>200%</option></select></label></div>
     {analyzed&&<p className="notice">{analyzed.isAnswerKey?t('Cevap anahtarı sayfası olarak önerildi.','Suggested answer-key page.'):t('Bu sayfada önerilen soru: ','Suggested questions on page: ')+analyzed.regions.length} · {analyzed.method.toUpperCase()}</p>}
     {analyzed?.issue&&<p role="alert" className="notice">{t('Bu sayfanın otomatik analizi eksik. Kutu çizin veya OCR ile yeniden deneyin.','Automatic analysis of this page is incomplete. Draw boxes or retry OCR.')}</p>}
     {analyzed?.text&&<details><summary>{t('Bu sayfanın okunan metni','Recognized page text')}</summary><pre className="question-raw">{analyzed.text}</pre><button disabled={busy} onClick={()=>{setKeyText(analyzed.text);setStatus(t('Metin manuel anahtar alanına alındı; kontrol edip okuyun.','Text copied to the manual key field; review and read it.'))}}>{t('Metni cevap anahtarı alanına al','Copy text to answer-key field')}</button></details>}
     <div className="product-chips" role="group" aria-label={t('Sayfa etkileşimi','Page interaction')}><button disabled={busy} aria-pressed={drawing} onClick={()=>setDrawing(true)}>{t('Kutu çiz','Draw box')}</button><button disabled={busy} aria-pressed={!drawing} onClick={()=>setDrawing(false)}>{t('Sayfayı kaydır','Pan page')}</button></div><p>{t('Soru ve şıkların tamamını içine alan bir kutu çiz. Yeşil/mor kutular taslaktır; yanlış olanları değiştir veya sil.','Draw a box around the complete question and choices. Colored boxes are drafts; replace or remove incorrect ones.')}</p>
     {url&&<div className="question-canvas-scroll"><div className="question-canvas" style={{width:zoom+'%',touchAction:drawing?'none':'pan-x pan-y',cursor:drawing?'crosshair':'grab'}} onPointerDown={e=>{if(!drawing||busy||e.button!==0)return;drag.current=point(e);setDragBox(undefined);e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(drag.current)setDragBox(toBox(drag.current,point(e)))}} onPointerUp={e=>{if(!drag.current)return;const next=toBox(drag.current,point(e));drag.current=undefined;setDragBox(undefined);if(next.w>=.005&&next.h>=.005)setBox(next)}} onPointerCancel={()=>{drag.current=undefined;setDragBox(undefined)}}>
      <img src={url} alt={t('PDF sayfası','PDF page')} draggable={false}/>
      {visibleRegions.map(({q,r,i})=><div key={q.id+'-'+i} className={'question-region '+(q.reviewed?'verified':'')+(q.id===selected?' selected':'')} style={{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'}}><span>{q.sourceNumber}{i?'+'+(i+1):''}</span></div>)}
      {(dragBox??box)&&<div className="question-region drawing" style={{left:(dragBox??box)!.x*100+'%',top:(dragBox??box)!.y*100+'%',width:(dragBox??box)!.w*100+'%',height:(dragBox??box)!.h*100+'%'}}/>}
     </div></div>}
     <details><summary>{t('Kutuyu sayısal düzenle (%)','Adjust box numerically (%)')}</summary><div className="form-grid">{(['x','y','w','h'] as const).map(k=><label key={k}>{({x:'X',y:'Y',w:t('Genişlik','Width'),h:t('Yükseklik','Height')})[k]} %<input type="number" min="0" max="100" step=".1" disabled={busy} value={box?percent(box[k]):k==='w'||k==='h'?100:0} onChange={e=>setBox(old=>({...old??{x:0,y:0,w:1,h:1},[k]:clamp(+e.target.value/100)}))}/></label>)}</div></details>
     <div className="actions"><button className="primary" disabled={busy||!box} onClick={addQuestion}><Plus size={18}/>{t('Kutudan yeni soru ekle','Add question from box')}</button>{q&&<><button disabled={busy||!box} onClick={()=>changeRegion()}>{t('Seçili bölgeyi değiştir','Replace selected region')}</button><button disabled={busy||!box||q.regions.length>=maxParts} onClick={()=>changeRegion(true)}>{t('Soruya ek parça ekle','Add part to question')}</button></>}</div>
    </section>
    <section className="product-panel question-review"><div className="product-step"><span>3</span><h2>{t('Sorular ve cevaplar','Questions and answers')}</h2></div>
     <div className="batch-metrics"><div><small>{t('Soru','Questions')}</small><strong>{questions.length}</strong></div><div><small>{t('Doğrulandı','Verified')}</small><strong>{verified}</strong></div><div><small>{t('Eksik cevap','Missing answers')}</small><strong>{unanswered}</strong></div></div>
     <p>{t('Otomatik öneriler kaydedilmez; numara, kutu ve cevabı doğrulamanız gerekir.','Suggestions are not confirmed automatically; verify number, box and answer.')}</p>
     <button disabled={busy||!questions.some(q=>!q.answer&&matches[q.id]?.status==='found')} onClick={applySuggestions}>{t('Yalnız eksik cevaplara öneri uygula','Apply suggestions to missing answers')}</button>
     <ul className="question-list">{questions.map((item,index)=><li key={item.id}><button className={item.id===selected?'soft':''} disabled={busy} onClick={()=>selectQuestion(item)}><span>{index+1} · {t('Basılı','Printed')} {item.sourceNumber} · {t('s.','p.')} {item.regions[0].page+1}</span><small>{item.reviewed?'✓ ':''}{item.answer||matches[item.id]?.letter&&'≈ '+matches[item.id].letter||'—'} · {item.section}</small></button></li>)}</ul>
     {!questions.length&&<p>{t('Henüz soru yok. Otomatik tara veya sayfada kutu çiz.','No questions yet. Detect automatically or draw a box on the page.')}</p>}
     {q&&<div className="question-editor"><h3>{t('Seçili soru','Selected question')} {questions.findIndex(x=>x.id===q.id)+1}</h3>
      <div className="form-grid"><label>{t('Basılı soru no','Printed question no')}<input type="number" min="1" max="9999" disabled={busy} value={q.sourceNumber} onChange={e=>edit(q.id,{sourceNumber:+e.target.value,answer:''})}/></label><label>{t('Bölüm','Section')}<input maxLength={150} disabled={busy} value={q.section} onChange={e=>edit(q.id,{section:e.target.value})}/></label><label>{t('Cevap eşleştirme grubu','Answer-key group')}<input maxLength={150} disabled={busy} list="question-key-groups" value={q.sourceTest??''} placeholder={t('Otomatik veya boş','Automatic or blank')} onChange={e=>edit(q.id,{sourceTest:e.target.value.trim()||undefined,answer:''})}/></label><datalist id="question-key-groups">{[...new Set(keys.flatMap(k=>k.test?[k.test]:[]))].map(group=><option key={group} value={group}/>)}</datalist><label>{t('Şık sayısı','Choices')}<select aria-label={t('Şık sayısı','Choices')} disabled={busy} value={q.choiceCount} onChange={e=>edit(q.id,{choiceCount:+e.target.value as 4|5,answer:answerAllowed(q.answer,+e.target.value as 4|5)?q.answer:''})}><option value={4}>A–D</option><option value={5}>A–E</option></select></label></div>
      <div className="actions">{q.regions.map((r,i)=><button key={i} disabled={busy} aria-pressed={part===i} onClick={()=>selectQuestion(q,i)}>{t('Parça','Part')} {i+1} · {r.page+1}</button>)}{q.regions.length>1&&<button disabled={busy} onClick={()=>{const regions=q.regions.filter((_,i)=>i!==part);edit(q.id,{regions});setPart(0);setBox(undefined);setPreview(undefined)}}>{t('Seçili parçayı sil','Remove selected part')}</button>}</div>
      <p className="notice">{matches[q.id]?.status==='found'?(t('Cevap önerisi: ','Suggested answer: ')+matches[q.id].letter+(manualKey?' · '+t('Manuel anahtar','Manual key'):matches[q.id].source?' · '+matches[q.id].source:'')):matches[q.id]?.status==='ambiguous'?t('Çakışan cevaplar: ','Conflicting answers: ')+(matches[q.id].choices??[]).join(', '):t('Cevap anahtarında kesin eşleşme yok. Elle seçin.','No confident answer-key match. Select manually.')}</p>
      <div className="actions">{letters.slice(0,q.choiceCount).map(a=><button key={a} disabled={busy} aria-pressed={q.answer===a} onClick={()=>edit(q.id,{answer:a})}>{a}</button>)}{q.answer&&<button disabled={busy} onClick={()=>edit(q.id,{answer:''})}>{t('Cevabı sil','Clear answer')}</button>}</div>
      <div className="actions"><button disabled={busy} onClick={()=>void showCrop()}><Eye size={18}/>{t('Kırpımı önizle','Preview crop')}</button><button className="icon-button" disabled={busy||questions[0]?.id===q.id} aria-label={t('Soruyu yukarı taşı','Move question up')} onClick={()=>changeQuestions(movePage(questions,questions.indexOf(q),-1))}><ArrowUp/></button><button className="icon-button" disabled={busy||questions.at(-1)?.id===q.id} aria-label={t('Soruyu aşağı taşı','Move question down')} onClick={()=>changeQuestions(movePage(questions,questions.indexOf(q),1))}><ArrowDown/></button><button disabled={busy} className="danger" onClick={()=>removeQuestion(q.id)}><Trash2 size={18}/>{t('Soruyu sil','Remove question')}</button></div>
      {previewReady&&preview&&<div className="question-crops">{preview.images.map((file,i)=><Image key={i} file={file} alt={t('Soru kırpımı','Question crop')+' '+(i+1)}/>)}<p>{t('Çözülebilirlik önizlemesi: bir şık seç ve anahtarla karşılaştır.','Solvability preview: pick a choice and compare against the key.')}</p><div className="actions">{letters.slice(0,q.choiceCount).map(a=><button key={a} aria-label={t('Deneme şıkkı','Try choice')+' '+a} aria-pressed={trial===a} disabled={!q.answer} onClick={()=>setTrial(a)}>{a}</button>)}</div>{trial&&<p role="status">{trial===q.answer?t('Doğru','Correct'):t('Yanlış','Incorrect')} · {t('Anahtar','Key')}: {q.answer}</p>}</div>}
      <label className="check"><input type="checkbox" disabled={busy||!canVerify} checked={q.reviewed} onChange={e=>edit(q.id,{reviewed:e.target.checked})}/>{t('Kırpımı ve doğru cevabı kontrol ettim','I checked the crop and correct answer')}</label>{!previewReady&&!q.reviewed&&<small>{t('Doğrulamadan önce kırpımı önizle.','Preview the crop before verifying.')}</small>}
     </div>}
    </section>
   </div>
   <section className="product-panel question-key"><div className="product-step"><span>4</span><h2>{t('Cevap anahtarı kontrolü','Answer-key review')}</h2></div><p>{keys.length} {t('anahtar kaydı','key candidates')} · {questions.filter(q=>matches[q.id]?.status==='found').length} {t('kesin öneri','confident suggestions')}</p>
    {!!keys.length&&<details><summary>{t('Bulunan anahtarı göster','Show detected key')}</summary><div className="key-candidates">{keys.map((k,i)=><span key={i}>{k.test? k.test+' · ':''}{k.number}-{k.letter}{!manualKey?' · '+t('s.','p.')+k.page:''}</span>)}</div></details>}
    <label>{t('Manuel cevap anahtarı (ör. 1-A, 2-C veya 1-3: A C B)','Manual answer key (e.g. 1-A, 2-C or 1-3: A C B)')}<textarea rows={3} value={keyText} disabled={busy} onChange={e=>setKeyText(e.target.value)}/></label><button disabled={busy||!keyText.trim()} onClick={useKey}>{t('Manuel anahtarı öneri olarak oku','Read manual key as suggestions')}</button>
    {!!missingKeys.length&&<div className="notice"><p>{t('Anahtarda var ama soru listesinde bulunmayan numaralar: ','Key numbers not represented in the question list: ')}{missingKeys.map(k=>(k.test?k.test+' ':'')+k.number).join(', ')}</p><label className="check"><input type="checkbox" checked={ackGap} onChange={e=>{setAckGap(e.target.checked);setOutput(undefined);setDelivered(undefined)}}/>{t('Eksikleri kontrol ettim; yalnız seçtiğim doğrulanmış soruları dışa aktaracağım.','I checked the gaps; export only my chosen verified questions.')}</label></div>}
   </section>
   <section className="product-panel"><div className="product-step"><span>5</span><h2>{t('Doğrulanmış DuayenPDF bankası','Verified DuayenPDF bank')}</h2></div><p>{verified}/{questions.length} {t('soru doğrulandı. ZIP yalnız tüm seçili soruların kutusu ve cevabı onaylandığında oluşturulur.','questions verified. ZIP is generated only after every selected crop and answer is confirmed.')}</p><progress aria-label={t('Doğrulama ilerlemesi','Verification progress')} max={Math.max(1,questions.length)} value={verified}/>
    <div className="actions"><button className="primary" disabled={busy||!ready} onClick={()=>void createBank()}><FileCheck size={18}/>{t('DuayenPDF ZIP oluştur','Create DuayenPDF ZIP')}</button>{output&&<button disabled={busy} onClick={()=>void job(async()=>{await deliver(output);setDelivered(output);setStatus(t('ZIP indirme başlatıldı.','ZIP download started.'))})}><Download size={18}/>{t('ZIP indir','Download ZIP')}</button>}</div>
    {output&&<p>{output.name} · {formatBytes(output.size)} · <a href="https://pdf.duayenalper.com/" target="_blank" rel="noreferrer">DuayenPDF</a></p>}
    <small>{t('BANK v1 • PNG soru bölgeleri, şıklar ve doğrulanmış cevaplar. İndirdiğiniz ZIP dosyasını DuayenPDF’ye yükleyin.','BANK v1 • PNG regions, choices and verified answers. Import the downloaded ZIP in DuayenPDF.')}</small>
   </section>
  </>}
 </div>
}
