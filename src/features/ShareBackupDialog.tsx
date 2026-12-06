import {useEffect,useId,useRef,useState} from 'react'
import {Copy,Download,QrCode,Share2,X} from 'lucide-react'
import type {PersonalCard} from '../services/my-card-contract'
import {personalFilename,publicContact,publicName,publicText,publicVcf} from '../services/my-card-contract'
import {cardCanvas,canvasFile,emailSignatureHtml,meetingBackgroundFile,qrCanvas,urlQrCanvas} from '../services/my-card-render'
import {deliver} from '../services/file-contract'
import {productUrl} from './Discovery'

type T=(tr:string,en:string)=>string
export type ShareHubTab='share'|'backup'
export const shareHubTabs=['share','backup'] as const

function pickCard(cards:PersonalCard[]){return cards.find(c=>c.isDefault)??cards[0]}

export function ShareBackupDialog({t,tab:initial='share',personal,backupReady,busy,onClose,onBackup,onOpenCard,onStatus}:{
  t:T
  tab?:ShareHubTab
  personal:PersonalCard[]
  backupReady:boolean
  busy:boolean
  onClose:()=>void
  onBackup:(share:boolean)=>Promise<void>
  onOpenCard:()=>void
  onStatus:(message:string)=>void
}){
  const dialogRef=useRef<HTMLDialogElement>(null)
  const titleId=useId()
  const [tab,setTab]=useState<ShareHubTab>(initial)
  const [localBusy,setLocalBusy]=useState(false)
  const [qrUrl,setQrUrl]=useState('')
  const [cardUrl,setCardUrl]=useState('')
  const [transferQr,setTransferQr]=useState('')
  const [status,setStatus]=useState('')
  const profile=pickCard(personal)
  const contact=profile?publicContact(profile):undefined
  const working=busy||localBusy
  useEffect(()=>{
    const dialog=dialogRef.current
    dialog?.showModal()
    return()=>{if(dialog?.open)dialog.close()}
  },[])
  useEffect(()=>{
    let alive=true
    if(!profile){setQrUrl('');setCardUrl('');return}
    void (async()=>{
      try{
        const [qr,card]=await Promise.all([qrCanvas(profile),cardCanvas(profile)])
        if(!alive)return
        setQrUrl(qr.toDataURL('image/png'))
        setCardUrl(card.toDataURL('image/png'))
      }catch{if(alive){setQrUrl('');setCardUrl('')}}
    })()
    return()=>{alive=false}
  },[profile])
  useEffect(()=>{
    let alive=true
    void urlQrCanvas(productUrl).then(c=>{if(alive)setTransferQr(c.toDataURL('image/png'))}).catch(()=>{if(alive)setTransferQr('')})
    return()=>{alive=false}
  },[])
  async function run(task:()=>Promise<void>,ok:string){
    setLocalBusy(true);setStatus('')
    try{await task();setStatus(ok);onStatus(ok)}
    catch(error){
      if(error instanceof Error&&error.message==='cancelled'){const msg=t('Paylaşım iptal edildi.','Sharing cancelled.');setStatus(msg);onStatus(msg);return}
      const fail=t('İşlem tamamlanamadı.','Could not complete the action.');setStatus(fail);onStatus(fail)
    }
    finally{setLocalBusy(false)}
  }
  async function send(file:File,share:boolean){
    const result=await deliver(file,share)
    if(result==='cancelled')throw new Error('cancelled')
  }
  return <dialog ref={dialogRef} className="share-backup-dialog" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();onClose()}}>
    <div className="section-heading dialog-heading">
      <h2 id={titleId}>{t('Paylaş ve yedekle','Share and back up')}</h2>
      <button type="button" className="icon-button" aria-label={t('Kapat','Close')} onClick={onClose}><X/></button>
    </div>
    <p className="workspace-temporary">{t('Hesap veya bulut yok. Çıktılar bu cihazda üretilir; paylaşımı siz başlatırsınız.','No account or cloud. Outputs are created on this device; you start every share.')}</p>
    <div className="studio-tabs share-hub-tabs" role="tablist" aria-label={t('Paylaşım bölümleri','Share sections')}>
      <button type="button" role="tab" aria-selected={tab==='share'} className={tab==='share'?'active':''} onClick={()=>setTab('share')}><Share2 size={16}/>{t('Anlık paylaşım','Instant share')}</button>
      <button type="button" role="tab" aria-selected={tab==='backup'} className={tab==='backup'?'active':''} onClick={()=>setTab('backup')}><Download size={16}/>{t('Yerel yedek','Local backup')}</button>
    </div>
    {tab==='share'?<div className="screen-flow" role="tabpanel">
      {!profile||!contact?<><p>{t('Kartvizitim’de bir kart oluşturunca QR, VCF ve PNG burada hazır olur.','Create a card in My Card to unlock QR, VCF and PNG here.')}</p>
        <div className="actions"><button type="button" className="primary" onClick={()=>{onClose();onOpenCard()}}>{t('Kartvizitim’i aç','Open My Card')}</button></div></>:
      <>
        <h3>{t('Anlık yerel','Instant local')}</h3>
        <p>{publicName(contact)} · {[contact.company,contact.jobTitle].filter(Boolean).join(' · ')||t('Kişisel kart','Personal card')}</p>
        <div className="share-hub-previews">
          {qrUrl?<img src={qrUrl} alt={t('Kart QR önizleme','Card QR preview')}/>:<p role="status">{t('QR hazırlanıyor…','Preparing QR…')}</p>}
          {cardUrl&&<img src={cardUrl} alt={t('Kart PNG önizleme','Card PNG preview')}/>}
        </div>
        <div className="actions">
          <button type="button" className="primary" disabled={working||!qrUrl} onClick={()=>void run(async()=>{await send(await canvasFile(await qrCanvas(profile),personalFilename(profile,'-qr.png')),false)},t('QR indirme başlatıldı.','QR download started.'))}><QrCode size={16}/>{t('QR indir','Download QR')}</button>
          <button type="button" disabled={working} onClick={()=>void run(async()=>{await send(new File([publicVcf(profile)],personalFilename(profile,'.vcf'),{type:'text/vcard'}),false)},t('VCF indirme başlatıldı.','VCF download started.'))}>{t('VCF indir','Download VCF')}</button>
          <button type="button" disabled={working} onClick={()=>void run(async()=>{await send(new File([publicVcf(profile)],personalFilename(profile,'.vcf'),{type:'text/vcard'}),true)},t('VCF paylaşımı tamamlandı.','VCF share completed.'))}><Share2 size={16}/>{t('VCF paylaş','Share VCF')}</button>
          <button type="button" disabled={working||!cardUrl} onClick={()=>void run(async()=>{await send(await canvasFile(await cardCanvas(profile),personalFilename(profile,'.png')),false)},t('PNG indirme başlatıldı.','PNG download started.'))}>{t('PNG indir','Download PNG')}</button>
          <button type="button" disabled={working||!cardUrl} onClick={()=>void run(async()=>{await send(await canvasFile(await cardCanvas(profile),personalFilename(profile,'.png')),true)},t('PNG paylaşımı tamamlandı.','PNG share completed.'))}>{t('PNG paylaş','Share PNG')}</button>
          <button type="button" disabled={working} onClick={()=>void run(async()=>{const text=publicText(profile);if(navigator.share&&(!navigator.canShare||navigator.canShare({text})))await navigator.share({text});else{await navigator.clipboard.writeText(text)}},t('Metin paylaşıldı veya kopyalandı.','Text shared or copied.'))}><Copy size={16}/>{t('Metin paylaş','Share text')}</button>
        </div>
        <h3>{t('Kurumsal çıktılar','Workplace outputs')}</h3>
        <p>{t('E-posta imzası HTML ve toplantı arka planı yerelde üretilir; sunucu yok.','Email signature HTML and meeting background stay local; no server.')}</p>
        <div className="actions">
          <button type="button" disabled={working} onClick={()=>void run(async()=>{await send(new File([emailSignatureHtml(profile)],personalFilename(profile,'-signature.html'),{type:'text/html'}),false)},t('İmza HTML indirme başlatıldı.','Signature HTML download started.'))}>{t('E-posta imzası HTML','Email signature HTML')}</button>
          <button type="button" disabled={working} onClick={()=>void run(async()=>{await send(await meetingBackgroundFile(profile),false)},t('Arka plan indirme başlatıldı.','Background download started.'))}>{t('Meet/Zoom arka planı','Meet/Zoom background')}</button>
          <button type="button" className="soft" onClick={()=>{onClose();onOpenCard()}}>{t('Kartvizitim stüdyosu','My Card studio')}</button>
        </div>
      </>}
    </div>:<div className="screen-flow" role="tabpanel">
      <h3>{t('JSON yedek','JSON backup')}</h3>
      <p>{t('Tam cihaz yedeği bu tarayıcıda hazırlanır. Bulut hesabı açılmaz; dosyayı siz saklarsınız.','The full device backup is prepared in this browser. No cloud account; you keep the file.')}</p>
      <div className="actions">
        <button type="button" className="primary" disabled={working||!backupReady} onClick={()=>void run(async()=>{await onBackup(false)},t('Yedek indirme başlatıldı.','Backup download started.'))}><Download size={16}/>{t('JSON indir','Download JSON')}</button>
        <button type="button" disabled={working||!backupReady} onClick={()=>void run(async()=>{await onBackup(true)},t('Yedek paylaşımı tamamlandı.','Backup share completed.'))}><Share2 size={16}/>{t('Yedeği paylaş','Share backup')}</button>
      </div>
      <h3>{t('QR ile aktar','Transfer with QR')}</h3>
      <p>{t('Ürün bağlantısını başka bir cihazda açmak için yerel QR. Yedek dosyasını QR içine gömmez.','Local QR to open the product on another device. It does not embed the backup file.')}</p>
      {transferQr?<img className="share-hub-transfer-qr" src={transferQr} alt={t('Ürün bağlantısı QR','Product URL QR')}/>:<p role="status">{t('QR hazırlanıyor…','Preparing QR…')}</p>}
      <div className="actions">
        <button type="button" disabled={working||!transferQr} onClick={()=>void run(async()=>{await send(await canvasFile(await urlQrCanvas(productUrl),'claudevizit-product-qr.png'),false)},t('Ürün QR indirme başlatıldı.','Product QR download started.'))}>{t('Ürün QR indir','Download product QR')}</button>
        <button type="button" disabled={working} onClick={()=>void run(async()=>{await navigator.clipboard.writeText(productUrl)},t('Bağlantı kopyalandı.','Link copied.'))}><Copy size={16}/>{t('Bağlantıyı kopyala','Copy link')}</button>
      </div>
      <p><a href={productUrl}>{productUrl}</a></p>
    </div>}
    {status&&<p role="status">{status}</p>}
  </dialog>
}
