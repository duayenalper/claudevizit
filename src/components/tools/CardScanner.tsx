import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,Settings2} from 'lucide-react'
import type {Translate} from '../../i18n'
import {ocr,ocrReady,prepareOcr} from '../../services/ocr'
import {artifactUrl} from '../../services/claude-capabilities'
import {applyClaudeJson,cardFromFields,emptyFields,extractionPrompt,fieldsFromOcrText,fieldsToVcf,type ScanFields} from '../../utils/claudeScanner'
import {deliver} from '../../services/file-contract'
import {cards} from '../../services/cards'
import type {Card} from '../../services/card-contract'

const ARTIFACT_KEY='kartvizit-claude-artifact'

type Mode='local'|'claude'
type Props={t:Translate;onBack:()=>void;language:'tur+eng'|'tur'|'eng';onSaved?:(card:Card)=>void}

function loadArtifact(){
  try{return localStorage.getItem(ARTIFACT_KEY)??''}catch{return ''}
}

export function CardScanner({t,onBack,language,onSaved}:Props){
  const [mode,setMode]=useState<Mode>('local')
  const [fields,setFields]=useState<ScanFields>(emptyFields)
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState('')
  const [settingsOpen,setSettingsOpen]=useState(false)
  const [artifact,setArtifact]=useState(loadArtifact)
  const [paste,setPaste]=useState('')
  const input=useRef<HTMLInputElement>(null)
  const abort=useRef<AbortController|undefined>(undefined)

  useEffect(()=>()=>{abort.current?.abort()},[])

  function saveArtifact(value:string){
    setArtifact(value)
    try{
      const url=artifactUrl(value)
      if(url)localStorage.setItem(ARTIFACT_KEY,url)
      else if(!value.trim())localStorage.removeItem(ARTIFACT_KEY)
      else localStorage.setItem(ARTIFACT_KEY,value)
    }catch{/* */}
  }

  async function runLocal(file:File){
    setBusy(true);setStatus(t('Yerel OCR çalışıyor…','Running local OCR…'))
    abort.current?.abort()
    const ctrl=new AbortController();abort.current=ctrl
    try{
      if(!await ocrReady()){
        if(!navigator.onLine)throw new Error('offline')
        await prepareOcr(()=>{})
      }
      const result=await ocr.recognize(file,language,()=>{},ctrl.signal)
      setFields(fieldsFromOcrText(result.text||''))
      setStatus(t('Alanları kontrol edin, sonra kartvizitlere kaydedin.','Review fields, then save to cards.'))
    }catch(e){
      if(e instanceof DOMException&&e.name==='AbortError')return
      setStatus(e instanceof Error&&e.message==='offline'
        ?t('OCR paketleri için çevrimdışı kaynak veya internet gerekir.','Offline OCR packs or internet required.')
        :t('OCR başarısız. Kaynakları hazırlayıp tekrar deneyin.','OCR failed. Prepare resources and retry.'))
    }finally{setBusy(false)}
  }

  function applyPaste(){
    try{
      const {fields:next,warnings}=applyClaudeJson(paste)
      setFields(next)
      setStatus(warnings.length?t('JSON uygulandı; bazı alanlar belirsiz.','JSON applied; some fields uncertain.'):t('Claude JSON uygulandı.','Claude JSON applied.'))
    }catch{
      setStatus(t('JSON okunamadı. Kartvizit analiz biçimini kontrol edin.','Could not read JSON. Check the card analysis format.'))
    }
  }

  async function downloadVcf(){
    try{
      await deliver(new File([fieldsToVcf(fields)],'claudevizit-scan.vcf',{type:'text/vcard'}),false)
      setStatus(t('VCF indirildi.','VCF downloaded.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  async function saveArchive(){
    const has=fields.fullName.trim()||fields.company.trim()||fields.email.trim()||fields.phone.trim()
    if(!has){setStatus(t('Kaydetmek için en az bir alan girin.','Enter at least one field to save.'));return}
    setBusy(true)
    try{
      const card=cardFromFields(fields)
      card.sourceType='scan'
      card.scanEngine=mode==='claude'?'claude':'tesseract'
      card.needsReview=true
      await cards.put(card)
      setStatus(t('Kartvizitlere eklendi.','Added to business cards.'))
      onSaved?.(card)
    }catch{
      setStatus(t('Arşive kaydedilemedi.','Could not save to archive.'))
    }finally{setBusy(false)}
  }

  const url=artifactUrl(artifact)

  return (
    <section className="id-tool-panel" aria-label={t('Kartvizit tarayıcı','Card scanner')}>
      <header className="id-tool-head">
        <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button>
        <h2>{t('Kartvizit Tara','Scan card')}</h2>
        <button type="button" className="id-icon-btn" onClick={()=>setSettingsOpen(v=>!v)} aria-label={t('Ayarlar','Settings')}><Settings2 size={18}/></button>
      </header>

      <div className="id-mode-toggle" role="group" aria-label={t('Tarama modu','Scan mode')}>
        <button type="button" className={mode==='local'?'is-active':undefined} onClick={()=>setMode('local')}>{t('Yerel Hızlı','Local Fast')}</button>
        <button type="button" className={mode==='claude'?'is-active':undefined} onClick={()=>setMode('claude')}>{t('Claude AI','Claude AI')} ✨</button>
      </div>

      {settingsOpen&&(
        <div className="id-scan-settings panel">
          <p>{t('Claude Yapıtı bağlantısı bu cihazda saklanır. API anahtarı veya otomatik yükleme yok.','Claude Artifact link is stored on this device. No API key or automatic upload.')}</p>
          <label>{t('Claude Artifact / endpoint','Claude Artifact / endpoint')}
            <input type="url" value={artifact} onChange={e=>saveArtifact(e.target.value)} placeholder="https://claude.ai/public/artifacts/…"/>
          </label>
        </div>
      )}

      {mode==='local'?(
        <div className="id-scan-local">
          <p>{t('Kamera veya galeriden kartvizit seçin. Metin cihazınızda okunur.','Choose a card from camera or gallery. Text is read on-device.')}</p>
          <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';if(f)void runLocal(f)}}/>
          <button type="button" className="id-primary" disabled={busy} onClick={()=>input.current?.click()}>{busy?t('Okunuyor…','Reading…'):t('Görsel seç / çek','Choose / capture')}</button>
        </div>
      ):(
        <div className="id-scan-claude">
          <p>{t('Görseli yalnızca siz Claude’a yüklersiniz. Claudevizit otomatik göndermez. Sonuç JSON’unu yapıştırın.','You upload the image to Claude yourself. Claudevizit never sends it. Paste the result JSON.')}</p>
          {url?<a className="button primary" href={url} target="_blank" rel="noopener noreferrer">{t('Claude Artifact’ı aç','Open Claude Artifact')}</a>:<a className="button" href="https://claude.ai/" target="_blank" rel="noopener noreferrer">{t('Claude’u aç','Open Claude')}</a>}
          <details><summary>{t('Çıkarım talimatı','Extraction prompt')}</summary>
            <textarea readOnly rows={4} value={extractionPrompt}/>
            <button type="button" onClick={()=>void navigator.clipboard?.writeText(extractionPrompt)}>{t('Talimatı kopyala','Copy prompt')}</button>
          </details>
          <label>{t('Claude JSON yapıştır','Paste Claude JSON')}
            <textarea rows={6} value={paste} onChange={e=>setPaste(e.target.value)}/>
          </label>
          <button type="button" className="id-primary" disabled={!paste.trim()} onClick={applyPaste}>{t('JSON uygula','Apply JSON')}</button>
        </div>
      )}

      <div className="id-scan-fields">
        {([
          ['fullName',t('Ad','Name')],
          ['jobTitle',t('Ünvan','Title')],
          ['company',t('Şirket','Company')],
          ['phone',t('Telefon','Phone')],
          ['email',t('E-posta','Email')],
          ['website',t('Web','Web')],
          ['address',t('Adres','Address')],
        ] as const).map(([key,label])=>(
          <label key={key}>{label}<input value={fields[key]} onChange={e=>setFields({...fields,[key]:e.target.value})}/></label>
        ))}
      </div>
      <div className="id-scan-actions">
        <button type="button" className="id-primary" disabled={busy} onClick={()=>void saveArchive()}>{t('Kartvizitlere kaydet','Save to cards')}</button>
        <button type="button" className="id-secondary" disabled={busy} onClick={()=>void downloadVcf()}>{t('VCF indir','Download VCF')}</button>
      </div>
      {status&&<p className="id-status" role="status">{status}</p>}
    </section>
  )
}
