import {useState} from 'react'
import {ArrowLeft} from 'lucide-react'
import type {Translate} from '../../i18n'
import type {PersonalCard} from '../../services/my-card-contract'
import {emailSignatureHtml} from '../../services/my-card-render'
import {deliver} from '../../services/file-contract'
import {personalFilename} from '../../services/my-card-contract'

type Props={t:Translate;onBack:()=>void;profile?:PersonalCard}

export function EmailSignature({t,onBack,profile}:Props){
  const [status,setStatus]=useState('')
  if(!profile)return (
    <section className="id-tool-panel">
      <header className="id-tool-head">
        <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button>
        <h2>{t('E-posta imzası','Email signature')}</h2>
      </header>
      <p>{t('Önce kartvizitinizi oluşturun.','Create your card first.')}</p>
    </section>
  )
  const card=profile
  const html=emailSignatureHtml(card)

  async function copy(){
    try{
      if(typeof ClipboardItem!=='undefined'&&navigator.clipboard?.write){
        await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([html],{type:'text/plain'})})])
      }else{
        await navigator.clipboard.writeText(html)
      }
      setStatus(t('İmza panoya kopyalandı. Gmail/Outlook’a yapıştırın.','Signature copied. Paste into Gmail/Outlook.'))
    }catch{setStatus(t('Kopyalanamadı; HTML indirin.','Could not copy; download HTML.'))}
  }

  async function download(){
    try{
      await deliver(new File([html],personalFilename(card,'-signature.html'),{type:'text/html'}),false)
      setStatus(t('HTML indirildi.','HTML downloaded.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  return (
    <section className="id-tool-panel" aria-label={t('E-posta imzası','Email signature')}>
      <header className="id-tool-head">
        <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button>
        <h2>{t('E-posta imzası','Email signature')}</h2>
      </header>
      <p>{t('Tek tıkla kopyalanabilir, Gmail/Outlook uyumlu zengin imza.','One-tap rich signature for Gmail/Outlook.')}</p>
      <div className="id-signature-preview" dangerouslySetInnerHTML={{__html:html}}/>
      <div className="actions">
        <button type="button" className="id-primary" onClick={()=>void copy()}>{t('İmzayı kopyala','Copy signature')}</button>
        <button type="button" onClick={()=>void download()}>{t('HTML indir','Download HTML')}</button>
      </div>
      {status&&<p className="id-status" role="status">{status}</p>}
    </section>
  )
}
