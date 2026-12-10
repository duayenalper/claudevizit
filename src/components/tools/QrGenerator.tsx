import {useEffect,useState} from 'react'
import {ArrowLeft,Download} from 'lucide-react'
import type {Translate} from '../../i18n'
import {deliver} from '../../services/file-contract'
import {qrCanvas,canvasFile} from '../../services/my-card-render'
import {personalFilename,type PersonalCard} from '../../services/my-card-contract'

type Props={t:Translate;onBack:()=>void;profile?:PersonalCard}

export function QrGenerator({t,onBack,profile}:Props){
  const [image,setImage]=useState<{canvas:HTMLCanvasElement;url:string}>()
  const [failed,setFailed]=useState(false)
  const [status,setStatus]=useState('')
  useEffect(()=>{
    let active=true
    setImage(undefined);setFailed(false)
    if(profile)void qrCanvas(profile).then(canvas=>{
      if(active)setImage({canvas,url:canvas.toDataURL('image/png')})
    }).catch(()=>{if(active)setFailed(true)})
    return()=>{active=false}
  },[profile])
  async function download(){
    if(!image||!profile)return
    try{await deliver(await canvasFile(image.canvas,personalFilename(profile,'-qr.png')))}
    catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }
  return <section className="id-tool-panel" aria-label={t('Kartvizit QR kodu','Card QR code')}>
    <header className="id-tool-head">
      <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={20}/></button>
      <h2>{t('Kartvizit QR kodu','Card QR code')}</h2>
    </header>
    {!profile?<p>{t('Önce kendi kartvizitinizi oluşturun.','Create your business card first.')}</p>:<>
      <p className="id-status">{t('Karşıdaki kişi kamerayla okutarak iletişim bilgilerinizi kaydedebilir.','Let someone scan this code to save your contact details.')}</p>
      {image?<><img className="id-qr-preview" src={image.url} alt="QR"/><button className="id-secondary id-qr-download" onClick={()=>void download()}><Download size={18}/>{t('QR kodunu indir','Download QR code')}</button></>:<p role="status">{failed?t('QR oluşturulamadı. Kartvizit bilgilerini kısaltmayı deneyin.','Could not create QR. Try shortening your card details.'):t('Hazırlanıyor…','Preparing…')}</p>}
    </>}
    {status&&<p role="alert">{status}</p>}
  </section>
}
