import {useEffect,useId,useRef,useState} from 'react'
import {HardDrive} from 'lucide-react'

type T=(tr:string,en:string)=>string
type Props={
  t:T
  ocrStatus:string|boolean
  ocrState:'idle'|'loading'|'ready'
  prepare:()=>void
}

export function offlinePillLabel(ocrStatus:string|boolean,t:T){
  if(ocrStatus===true)return t('Çevrimdışı Hazır • Cihazda','Offline Ready • On device')
  if(ocrStatus==='prepared')return t('Önbellek bekleniyor','Waiting for app cache')
  if(ocrStatus==='failed')return t('Kaynaklar indirilemedi','Resources failed')
  if(typeof ocrStatus==='string')return t('Kaynaklar indiriliyor','Downloading resources')
  return t('Cihazda hazır değil','Not ready on device')
}

export function OfflineStatusPill({t,ocrStatus,ocrState,prepare}:Props){
  const [open,setOpen]=useState(false)
  const root=useRef<HTMLDivElement>(null)
  const panelId=useId()
  const label=offlinePillLabel(ocrStatus,t)
  const state=ocrStatus===true?'ready':ocrState==='loading'?'loading':ocrStatus==='failed'?'warn':'idle'
  useEffect(()=>{
    if(!open)return
    const onDoc=(e:MouseEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false)}
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)}
    document.addEventListener('mousedown',onDoc)
    document.addEventListener('keydown',onKey)
    return()=>{document.removeEventListener('mousedown',onDoc);document.removeEventListener('keydown',onKey)}
  },[open])
  return <div className="status-pill-wrap" ref={root}>
    <button
      type="button"
      className="network status-pill"
      data-online={ocrStatus===true}
      data-state={state}
      aria-label={label}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={()=>setOpen(v=>!v)}
    >
      <HardDrive/>
      <span aria-hidden="true">{label}</span>
    </button>
    {open&&<div className="status-pill-popover" id={panelId} role="dialog" aria-label={t('Çevrimdışı kaynaklar','Offline resources')}>
      <p><strong>{t('Çevrimdışı Hazır • Cihazda','Offline Ready • On device')}</strong></p>
      <p>{t('OCR kaynakları yaklaşık 17 MB. Dosyalar yalnızca bu cihazda önbelleğe alınır; hesap veya bulut yoktur.','OCR resources are about 17 MB. Files stay in this device cache only; there is no account or cloud.')}</p>
      <p role="status">{ocrStatus===true?t('OCR kaynakları hazır; çevrimdışı kullanım için uygulama önbelleği etkinleşmeli.','OCR resources ready; offline use requires the app cache to activate.'):ocrStatus==='failed'?t('OCR kaynakları indirilemedi. Yeniden deneyin.','OCR resource download failed. Retry.'):typeof ocrStatus==='string'?t('Kaynaklar indiriliyor','Downloading resources')+' · '+ocrStatus:ocrStatus?t('Çevrimdışı tarama hazır','Offline scanning ready'):t('Çevrimdışı tarama için OCR kaynaklarını indirin. İlk taramada gereken dosyalar internetten alınır (yaklaşık 17 MB).','Download OCR resources for offline scanning. The first scan fetches the required files online (about 17 MB).')}</p>
      {ocrStatus!==true&&<button type="button" className="primary" disabled={ocrState==='loading'} onClick={()=>{prepare();if(ocrState!=='loading')setOpen(true)}}>{t('OCR kaynaklarını indir','Download OCR resources')}</button>}
      <button type="button" className="plain" onClick={()=>setOpen(false)}>{t('Kapat','Close')}</button>
    </div>}
  </div>
}
