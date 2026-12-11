import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,Settings2} from 'lucide-react'
import type {Translate} from '../../i18n'
import {ocr,ocrReady,prepareOcr} from '../../services/ocr'
import {artifactUrl} from '../../services/claude-capabilities'
import {extractionDrafts,extractionPrompt} from '../../services/claude-extraction'
import {BusinessCardParser} from '../../services/parser'
import {transformImage} from '../../services/image-tools'
import {cards,db} from '../../services/cards'
import {cardSchema,labelOf,newCard,type Card} from '../../services/card-contract'
import {ContactValues} from '../card/ContactValues'
import {useTemporaryWork} from '../../services/temporary-work'

const ARTIFACT_KEY='kartvizit-claude-artifact'
type Mode='manual'|'local'|'claude'
type Props={t:Translate;onBack:()=>void;language:'tur+eng'|'tur'|'eng';onSaved?:(card:Card)=>void;editing?:Card}

function loadArtifact(){try{return localStorage.getItem(ARTIFACT_KEY)??''}catch{return ''}}
export function CardScanner({t,onBack,language,onSaved,editing}:Props){
 const [mode,setMode]=useState<Mode>('manual')
 const [draft,setDraft]=useState<Card>(()=>editing??newCard())
 const [initial]=useState(()=>JSON.stringify(draft))
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[error,setError]=useState('')
 const [settingsOpen,setSettingsOpen]=useState(false),[advanced,setAdvanced]=useState(false)
 const [artifact,setArtifact]=useState(loadArtifact),[paste,setPaste]=useState('')
 const [candidates,setCandidates]=useState<ReturnType<typeof extractionDrafts>>([])
 const [photo,setPhoto]=useState<File>(),[photoUrl,setPhotoUrl]=useState('')
 const [saved,setSaved]=useState(false)
 const input=useRef<HTMLInputElement>(null),camera=useRef<HTMLInputElement>(null),abort=useRef<AbortController|undefined>(undefined)
 const dirty=JSON.stringify(draft)!==initial||!!paste.trim()||!!photo
 useTemporaryWork(!saved&&(dirty||busy))
 useEffect(()=>()=>abort.current?.abort(),[])
 useEffect(()=>{if(!photo){setPhotoUrl('');return}const url=URL.createObjectURL(photo);setPhotoUrl(url);return()=>URL.revokeObjectURL(url)},[photo])
 function patch(next:Partial<Card>){setDraft(d=>({...d,...next}))}
 function changeMode(next:Mode){if(busy)return;setMode(next);setError('');setStatus('')}
 function saveArtifact(value:string){setArtifact(value);try{const url=artifactUrl(value);if(url)localStorage.setItem(ARTIFACT_KEY,url);else if(!value.trim())localStorage.removeItem(ARTIFACT_KEY)}catch{/* local storage unavailable */}}
 async function runLocal(file:File){
  if(busy)return
  if(dirty&&!confirm(t('Mevcut taslak yeni tarama ile değiştirilsin mi?','Replace the current draft with a new scan?')))return
  setBusy(true);setError('');setStatus(t('Görsel hazırlanıyor…','Preparing image…'))
  const ctrl=new AbortController();abort.current=ctrl
  try{
   // Bound the recognition input and let the shared decoder handle orientation.
   const prepared=await transformImage(file,{mime:'image/png',quality:1,background:'#ffffff',rotation:0,resize:{mode:'long',value:1900}},ctrl.signal)
   ctrl.signal.throwIfAborted();setPhoto(/image\/(jpeg|png|webp)/.test(file.type)?file:prepared.file)
   if(!await ocrReady()){
    if(!navigator.onLine)throw Error('offline')
    await prepareOcr((n,total)=>{if(!ctrl.signal.aborted)setStatus(t('OCR kaynakları indiriliyor','Downloading OCR resources')+' '+n+'/'+total)})
   }
   ctrl.signal.throwIfAborted()
   const result=await ocr.recognize(prepared.file,language,p=>{if(!ctrl.signal.aborted)setStatus(t('Yerel OCR','Local OCR')+' · '+Math.round(p*100)+'%')},ctrl.signal,undefined,'sparse')
   ctrl.signal.throwIfAborted()
   const card=new BusinessCardParser().parse(result)
   setDraft(card);setCandidates([]);setPaste('')
   setStatus(t('Alanları fotoğraf ve ham metinle karşılaştırıp kontrol edin.','Review fields against the photo and recognized text.'))
   if(!result.text.trim())setError(t('Okunabilir metin bulunamadı. Daha net bir fotoğraf deneyin veya elle girin.','No readable text found. Try a clearer photo or enter details manually.'))
  }catch(e){
   if(ctrl.signal.aborted){setStatus(t('Tarama iptal edildi.','Scan cancelled.'));return}
   setStatus('');setError(e instanceof Error&&e.message==='offline'?t('OCR paketlerini ilk kullanımda internetle hazırlayın.','An internet connection is needed to prepare OCR resources the first time.'):t('Görsel okunamadı. Daha net bir JPEG, PNG veya WebP deneyin.','Could not read the image. Try a clearer JPEG, PNG or WebP.'))
  }finally{if(abort.current===ctrl){abort.current=undefined;setBusy(false)}}
 }
 function chooseCandidate(c:ReturnType<typeof extractionDrafts>[number]){
  setDraft(c.card);setPhoto(undefined)
  setStatus(c.uncertain.length?t('Belirsiz alanlar: ','Uncertain fields: ')+c.uncertain.join(', '):t('JSON uygulandı. Alanları kontrol edin.','JSON applied. Review the fields.'))
 }
 function applyPaste(){
  try{const next=extractionDrafts(paste);setCandidates(next);setError('');if(next.length===1)chooseCandidate(next[0]);else setStatus(t('Birden fazla kart bulundu; düzenlemek istediğiniz kartı seçin.','Multiple cards found; select the card to review.'))}
  catch{setError(t('JSON okunamadı. Kartvizit analiz biçimini kontrol edin.','Could not read JSON. Check the extraction format.'))}
 }
 async function saveArchive(){
  const next:Card={...draft,fullName:draft.fullName.trim(),jobTitle:draft.jobTitle.trim(),company:draft.company.trim(),
   phoneNumbers:draft.phoneNumbers.map(p=>({...p,number:p.number.trim()})).filter(p=>p.number),
   emailAddresses:draft.emailAddresses.map(v=>v.trim()).filter(Boolean),websites:draft.websites.map(v=>v.trim()).filter(Boolean),
   socialLinks:draft.socialLinks.map(v=>v.trim()).filter(Boolean),addresses:draft.addresses.filter(a=>Object.values(a).some(v=>v.trim())),
   updatedAt:new Date().toISOString(),needsReview:false}
  if(!labelOf(next).trim()&&!next.emailAddresses.length&&!next.phoneNumbers.length&&!next.websites.length){setError(t('Ad, şirket, telefon, e-posta veya web adresi girin.','Enter a name, company, phone, email or website.'));return}
  setBusy(true);setError('')
  try{
   await db.transaction('rw',cards,async()=>{
    if(editing&&(await cards.get(editing.id))?.updatedAt!==editing.updatedAt)throw Error('stale')
    await cards.put(cardSchema.parse(next))
   })
   setSaved(true);onSaved?.(next)
  }catch(e){setError(e instanceof Error&&e.message==='stale'?t('Kart başka bir ekranda değişti. Yeniden açın.','This card changed in another screen. Reopen it.'):t('Arşive kaydedilemedi. Alanların uzunluğunu kontrol edin.','Could not save. Check field lengths.'))}
  finally{setBusy(false)}
 }
 const url=artifactUrl(artifact)
 const name=draft.fullName||[draft.firstName,draft.lastName].filter(Boolean).join(' ')
 return <section className="id-tool-panel" aria-label={t('Kartvizit tarayıcı','Card scanner')}>
  <header className="id-tool-head"><button type="button" className="id-icon-btn" onClick={()=>{if(!dirty&&!busy||confirm(t('Kaydedilmemiş bilgiler silinsin mi?','Discard unsaved details?')))onBack()}} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button><h2>{editing?t('Kartviziti düzenle','Edit contact'):t('Kartvizit ekle','Add contact')}</h2></header>
  {!editing&&<>
   <div className="id-mode-toggle" role="group" aria-label={t('Tarama modu','Scan mode')}><button type="button" className={mode==='manual'?'is-active':undefined} disabled={busy} onClick={()=>changeMode('manual')}>{t('Elle gir','Manual')}</button><button type="button" disabled={busy} className={mode==='local'?'is-active':undefined} onClick={()=>changeMode('local')}>{t('Fotoğraf tara','Scan photo')}</button></div>
   <details open={advanced} onToggle={e=>setAdvanced(e.currentTarget.open)}><summary>{t('Gelişmiş seçenekler','Advanced options')}</summary><button type="button" disabled={busy} className="id-secondary" onClick={()=>changeMode('claude')}>{t('Claude JSON aktarımı (manuel)','Claude JSON import (manual)')}</button></details>
  </>}
  {mode==='local'&&<div className="id-scan-local">
   <p>{t('Kartvizit fotoğrafı seçin. Metin cihazınızda okunur; kayıt öncesi kontrol sizde.','Choose a card photo. Text is read on-device; review before saving.')}</p>
   <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" aria-label={t('Kartvizit görseli','Card image')} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void runLocal(f)}}/>
   <input ref={camera} hidden type="file" accept="image/*" capture="environment" aria-label={t('Kamera görseli','Camera image')} onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void runLocal(f)}}/>
   <div className="actions"><button type="button" className="id-primary" disabled={busy} onClick={()=>input.current?.click()}>{t('Görsel seç','Choose image')}</button><button type="button" disabled={busy} onClick={()=>camera.current?.click()}>{t('Kamera','Camera')}</button>{busy&&<button type="button" onClick={()=>abort.current?.abort()}>{t('İptal','Cancel')}</button>}</div>
  </div>}
  {mode==='claude'&&<div className="id-scan-claude">
   <p>{t('Bu otomatik AI entegrasyonu değildir. Görseli yalnızca siz Claude’a yüklersiniz. Duayen Tools otomatik göndermez. Sonuç JSON’unu yapıştırın.','This is not an automatic AI integration. You upload the image to Claude yourself. Duayen Tools never sends it. Paste the result JSON.')}</p>
   <div className="actions"><a className="button" href={url||'https://claude.ai/'} target="_blank" rel="noopener noreferrer">{t('Claude’u aç','Open Claude')}</a><button type="button" onClick={()=>setSettingsOpen(v=>!v)}><Settings2 size={18}/>{t('Yapıt bağlantısı','Artifact link')}</button></div>
   {settingsOpen&&<label>{t('Claude Artifact adresi','Claude Artifact URL')}<input type="url" value={artifact} onChange={e=>saveArtifact(e.target.value)}/></label>}
   <details><summary>{t('Çıkarım talimatı','Extraction prompt')}</summary><textarea readOnly rows={4} value={extractionPrompt}/><button type="button" onClick={()=>void navigator.clipboard.writeText(extractionPrompt).then(()=>setStatus(t('Talimat kopyalandı.','Prompt copied.'))).catch(()=>setError(t('Talimatı elle kopyalayın.','Copy the prompt manually.')))}>{t('Talimatı kopyala','Copy prompt')}</button></details>
   <label>{t('Claude JSON yapıştır','Paste Claude JSON')}<textarea rows={5} value={paste} onChange={e=>{setPaste(e.target.value);setCandidates([])}}/></label><button type="button" className="id-primary" disabled={!paste.trim()} onClick={applyPaste}>{t('JSON uygula','Apply JSON')}</button>
   {candidates.length>1&&<div className="actions">{candidates.map((c,i)=><button key={c.card.id} aria-pressed={draft.id===c.card.id} onClick={()=>chooseCandidate(c)}>{i+1} · {labelOf(c.card)||c.card.emailAddresses[0]||t('Kart','Card')}</button>)}</div>}
  </div>}
  {status&&<p className="id-status" role="status">{status}</p>}{error&&<p className="notice" role="alert">{error}</p>}
  {(photoUrl||draft.rawOcrText)&&<section className="id-review-source"><h3>{t('Tarama kaynağı','Scan source')}</h3>{photoUrl&&<img src={photoUrl} alt={t('Kartvizit fotoğrafı','Card photo')}/>}<details><summary>{t('Okunan ham metin','Recognized raw text')}</summary><pre>{draft.rawOcrText||t('Henüz okunmadı.','Not recognized yet.')}</pre></details><p>{t('Fotoğraf yalnızca bu oturumda gösterilir; arşive eklenmez.','The photo is temporary and is not stored in the archive.')}</p></section>}
  <form className="id-scan-fields" onSubmit={e=>{e.preventDefault();void saveArchive()}}>
   <label>{t('Ad','Name')}<input maxLength={1500} disabled={busy} value={name} onChange={e=>patch({fullName:e.target.value,firstName:'',lastName:''})}/></label>
   <label>{t('Ünvan','Title')}<input maxLength={1500} disabled={busy} value={draft.jobTitle} onChange={e=>patch({jobTitle:e.target.value})}/></label>
   <label>{t('Şirket','Company')}<input maxLength={1500} disabled={busy} value={draft.company} onChange={e=>patch({company:e.target.value})}/></label>
   <ContactValues label={t('Telefon','Phone')} type="tel" values={draft.phoneNumbers.map(p=>p.number)} onChange={(values,indices)=>patch({phoneNumbers:values.map((number,i)=>({number,kind:draft.phoneNumbers[indices[i]]?.kind??'work'}))})} t={t} disabled={busy}/>
   <ContactValues label={t('E-posta','Email')} type="email" values={draft.emailAddresses} onChange={emailAddresses=>patch({emailAddresses})} t={t} disabled={busy}/>
   <ContactValues label={t('Web','Web')} values={draft.websites} onChange={websites=>patch({websites})} t={t} disabled={busy}/>
   <label>{t('Adres','Address')}<input maxLength={1500} disabled={busy} value={draft.addresses[0]?.street??''} onChange={e=>patch({addresses:[{street:e.target.value,city:draft.addresses[0]?.city??'',country:draft.addresses[0]?.country??'',postalCode:draft.addresses[0]?.postalCode??''},...draft.addresses.slice(1)]})}/></label>
   <details><summary>{t('Ek bilgiler','Additional details')}</summary><div className="id-scan-fields"><label>{t('Bölüm','Department')}<input maxLength={1500} disabled={busy} value={draft.department} onChange={e=>patch({department:e.target.value})}/></label><ContactValues label={t('Sosyal bağlantı','Social link')} values={draft.socialLinks} onChange={socialLinks=>patch({socialLinks})} t={t} disabled={busy}/><label>{t('Not','Note')}<textarea maxLength={30000} disabled={busy} value={draft.notes} onChange={e=>patch({notes:e.target.value})}/></label></div></details>
   <button type="submit" className="id-primary" disabled={busy||mode==='claude'&&candidates.length>1&&!candidates.some(c=>c.card.id===draft.id)}>{t('Kaydet','Save')}</button>
  </form>
 </section>
}
