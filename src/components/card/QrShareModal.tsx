import {useEffect,useState} from 'react'
import type {Translate} from '../../i18n'
import {publicContact,publicName,type PersonalCard} from '../../services/my-card-contract'
import {qrCanvas} from '../../services/my-card-render'

type Props={profile:PersonalCard;t:Translate;onClose:()=>void}

export function QrShareModal({profile,t,onClose}:Props){
  const [url,setUrl]=useState<string>()
  const [error,setError]=useState(false)
  const c=publicContact(profile)
  const name=publicName(c)

  useEffect(()=>{
    let active=true
    setError(false)
    void qrCanvas(profile).then(canvas=>{
      if(!active)return
      setUrl(canvas.toDataURL('image/png'))
    }).catch(()=>{if(active)setError(true)})
    return()=>{active=false}
  },[profile])

  useEffect(()=>{
    let lock:WakeLockSentinel|undefined
    let alive=true
    async function request(){
      if(!alive||document.visibilityState!=='visible'||!navigator.wakeLock)return
      try{
        const next=await navigator.wakeLock.request('screen')
        if(!alive||document.visibilityState!=='visible')await next.release()
        else lock=next
      }catch{/* optional */}
    }
    function onVis(){
      if(document.visibilityState==='visible')void request()
      else{void lock?.release();lock=undefined}
    }
    void request()
    document.addEventListener('visibilitychange',onVis)
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()}
    window.addEventListener('keydown',onKey)
    return()=>{
      alive=false
      document.removeEventListener('visibilitychange',onVis)
      window.removeEventListener('keydown',onKey)
      void lock?.release()
    }
  },[onClose])

  return (
    <div className="id-qr-modal" role="dialog" aria-modal="true" aria-label={t('Tam ekran QR','Full-screen QR')}>
      <button type="button" className="id-qr-close" onClick={onClose} aria-label={t('Kapat','Close')}>×</button>
      <div className="id-qr-body">
        <h2>{name||'Claudevizit'}</h2>
        <p>{[c.jobTitle,c.company].filter(Boolean).join(' · ')}</p>
        {url?<img src={url} alt={t('İletişim QR kodu','Contact QR code')}/>:error?<p role="alert">{t('QR oluşturulamadı. Alanları kısaltın veya VCF paylaşın.','Could not build QR. Shorten fields or share VCF.')}</p>:<p role="status">{t('Hazırlanıyor…','Preparing…')}</p>}
        <p className="id-qr-hint">{t('Kameranızla okutun; desteklenmezse VCF paylaşın.','Scan with a camera; share VCF if unsupported.')}</p>
      </div>
    </div>
  )
}
