import {lazy,Suspense,useEffect,useId,useRef,useState} from 'react'
import {X} from 'lucide-react'
import {confirmDiscard} from '../services/temporary-work'
import {deliver} from '../services/file-contract'
import {urlQrCanvas,canvasFile} from '../services/my-card-render'

type T=(tr:string,en:string)=>string
export const quickDrawerTools=['compress','convert','target','text-ocr','quick-qr'] as const
export type QuickDrawerTool=typeof quickDrawerTools[number]
export function isQuickDrawerTool(id:string):id is QuickDrawerTool{return (quickDrawerTools as readonly string[]).includes(id)}

const ImageTools=lazy(()=>import('./ImageTools').then(m=>({default:m.ImageTools})))
const DocumentTools=lazy(()=>import('./DocumentTools').then(m=>({default:m.DocumentTools})))

function QuickQrPanel({t}:{t:T}){
  const [text,setText]=useState('')
  const [url,setUrl]=useState('')
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState('')
  useEffect(()=>{
    let alive=true
    const timer=setTimeout(()=>{
      void (async()=>{
        if(!text.trim()){if(alive)setUrl('');return}
        try{
          const canvas=await urlQrCanvas(text.trim().slice(0,1200))
          if(alive)setUrl(canvas.toDataURL('image/png'))
        }catch{if(alive)setUrl('')}
      })()
    },160)
    return()=>{alive=false;clearTimeout(timer)}
  },[text])
  async function download(){
    if(!text.trim()){setStatus(t('Önce metin girin.','Enter text first.'));return}
    setBusy(true);setStatus('')
    try{
      const canvas=await urlQrCanvas(text.trim().slice(0,1200))
      await deliver(await canvasFile(canvas,'claudevizit-quick-qr.png'),false)
      setStatus(t('İndirme başlatıldı.','Download started.'))
    }catch{setStatus(t('QR oluşturulamadı.','Could not create QR.'))}
    finally{setBusy(false)}
  }
  return <div className="screen-flow">
    <p>{t('Metinden yerel QR üretin. Dosya arşive yazılmaz.','Generate a local QR from text. Nothing is archived.')}</p>
    <label>{t('Metin veya bağlantı','Text or link')}<textarea rows={5} maxLength={1200} value={text} onChange={e=>setText(e.target.value)} aria-label={t('Metin veya bağlantı','Text or link')}/></label>
    {url?<img className="utility-preview" src={url} alt={t('Hızlı QR önizleme','Quick QR preview')}/>:<p role="status">{t('Yazmaya başlayın','Start typing')}</p>}
    <div className="actions"><button type="button" className="primary" disabled={busy||!text.trim()} onClick={()=>void download()}>{t('QR indir','Download QR')}</button></div>
    {status&&<p role="status">{status}</p>}
  </div>
}

export function QuickToolDrawer({tool,t,onClose,onAdvanced,onContact}:{tool:QuickDrawerTool;t:T;onClose:()=>void;onAdvanced:(id:string)=>void;onContact:(text:string)=>void}){
  const dialogRef=useRef<HTMLDialogElement>(null)
  const titleId=useId()
  const title=tool==='compress'?t('Fotoğraf sıkıştır','Compress photo'):tool==='convert'?t('Format değiştir','Convert format'):tool==='target'?t('Fotoğrafı küçült','Reduce photo size'):tool==='text-ocr'?t('Görselden metin çıkar','Extract text from image'):t('Hızlı QR','Quick QR')
  useEffect(()=>{
    const dialog=dialogRef.current
    dialog?.showModal()
    return()=>{if(dialog?.open)dialog.close()}
  },[])
  function requestClose(){
    if(!confirmDiscard(t))return
    onClose()
  }
  return <dialog ref={dialogRef} className="quick-tool-drawer" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();requestClose()}}>
    <div className="quick-tool-drawer-panel">
      <div className="section-heading dialog-heading">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="icon-button" aria-label={t('Çekmeceyi kapat','Close drawer')} onClick={requestClose}><X/></button>
      </div>
      <p className="workspace-temporary">{t('Hızlı araç: ana sayfa açık kalır. Çıktıyı indirin; dosyalar kaydedilmez.','Quick tool: home stays open. Download results; files are not saved.')}</p>
      <div className="quick-tool-drawer-body">
        <Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p>}>
          {tool==='text-ocr'?<DocumentTools t={t} initial="text-ocr" onContact={text=>onContact(text)} onBack={()=>onAdvanced('text-ocr')}/>:
            tool==='quick-qr'?<QuickQrPanel t={t}/>:
            <ImageTools t={t} initial={tool}/>}
        </Suspense>
      </div>
      <div className="actions quick-tool-drawer-foot">
        <button type="button" className="soft" onClick={()=>{if(!confirmDiscard(t))return;onAdvanced(tool==='quick-qr'?'my-card':tool)}}>{t('Gelişmiş ayarları tam ekranda aç','Open advanced settings full screen')}</button>
        <button type="button" onClick={requestClose}>{t('Kapat','Close')}</button>
      </div>
    </div>
  </dialog>
}
