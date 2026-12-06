import {useEffect,useState} from 'react'
import type {Translate} from '../i18n'
import {platformCapabilities} from '../services/platform-capabilities'
import {listIncoming,takeIncoming,type IncomingItem} from '../services/incoming-share'
export type Handoff='ocr'|'qr'|'text'|'bridge'|'json'|'vault'|'contacts-vault'
export function PlatformHelp({t}:{t:Translate}){
 const [cap,setCap]=useState(platformCapabilities)
 useEffect(()=>{const refresh=()=>setCap(platformCapabilities());navigator.serviceWorker?.addEventListener('controllerchange',refresh);window.addEventListener('focus',refresh);return()=>{navigator.serviceWorker?.removeEventListener('controllerchange',refresh);window.removeEventListener('focus',refresh)}},[])
 return <details className="panel"><summary>{t('Platform özellikleri','Platform features')}</summary>
 <p>{t('Telefon rehberi','Phone contacts')}: {cap.contactPicker?t('Seçici mevcut; alanlar ve izinler cihazda belirlenir.','Picker available; fields and permissions depend on device.'):t('VCF dosyası kullanın.','Use a VCF file.')}</p>
 <p>{t('Dosya paylaşma','File sharing')}: {cap.fileShare?t('Örnek dosya paylaşılabilir; destek türe göre değişir.','Sample file shareable; support varies by type.'):t('Dosyayı indirin.','Download the file.')}</p>
 <p>{t('Paylaşım alma','Receive shares')}: {cap.shareTarget==='unverified'?t('Kurulu uygulama; sistem menüsü desteği doğrulanmadı.','Installed app; OS menu support unverified.'):t('Kurulum ve aktif uygulama önbelleği gerekebilir.','Installation and active app cache may be required.')} {t('Alternatif: dosyayı kaydedip uygulamadan açın.','Alternatively save the file and open it here.')}</p>
 <p>{t('Dosya açma','File opening')}: {t('Manuel dosya seçici.','Manual file picker.')}</p><p>{t('Pano','Clipboard')}: {cap.clipboard?t('Düğmeyle izin isteyebilir.','May request permission on click.'):t('Manuel yapıştırın.','Paste manually.')}</p></details>
}
export function IncomingContent({t,blocked,accept}:{t:Translate;blocked:boolean;accept:(action:Handoff,items:IncomingItem[])=>Promise<void>}){
 const [items,setItems]=useState<IncomingItem[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('')
 useEffect(()=>{let active=true;const refresh=()=>void listIncoming().then(rows=>{if(active)setItems(rows)}).catch(()=>{if(active)setError('storage')})
  refresh();const query=new URL(location.href);if(query.searchParams.has('incoming')){
    if(query.searchParams.get('incoming')==='error')setError('invalid')
    query.searchParams.delete('incoming')
    // Keep the legacy shell after share-target handoff so reload still owns IncomingContent
    // (bare / is the Identity card shell).
    if(!query.searchParams.has('tool'))query.searchParams.set('tool','home')
    history.replaceState(null,'',query.href)
  }
  const message=(event:MessageEvent)=>{if(event.data?.type==='INCOMING_READY')refresh()}
  navigator.serviceWorker?.addEventListener('message',message);window.addEventListener('focus',refresh);const timer=setInterval(refresh,60000)
  return()=>{active=false;navigator.serviceWorker?.removeEventListener('message',message);window.removeEventListener('focus',refresh);clearInterval(timer)}
 },[])
 async function act(ids:string[],action?:Handoff){setBusy(true);setError('');try{const selected=await takeIncoming(ids);setItems(await listIncoming());if(action&&selected.length)await accept(action,selected)}catch{setError('invalid')}finally{setBusy(false)}}
 if(!items.length&&!error)return null
 const images=items.filter(i=>i.kind==='image')
 return <section className="panel screen-flow" aria-label={t('Gelen İçerik','Incoming Content')}>
 <h2>{t('Gelen İçerik','Incoming Content')} ({items.length})</h2>
 <p>{t('Geçici içerik bir saat sonra geçersiz olur ve sonraki uygulama erişiminde silinir; arşive yazılmadı. İşlem seçmek mevcut çalışma ekranını değiştirebilir.','Temporary content expires after one hour and is removed on next app access; not archived. Choosing an action may replace the current workspace.')}</p>
 {blocked&&<p role="status">{t('Önce açık düzenleme işlemini tamamlayın veya iptal edin.','Finish or cancel the open editing operation first.')}</p>}
 {error&&<p role="alert">{t('İçerik alınamadı, desteklenmiyor veya yerel sınırlar aşıldı. Manuel dosya seçiciyi kullanın.','Content could not be received, is unsupported or exceeds local limits. Use the manual file picker.')} <button onClick={()=>setError('')}>{t('Kapat','Dismiss')}</button></p>}
 {images.length>1&&<button disabled={blocked||busy} onClick={()=>void act(images.map(i=>i.id),'ocr')}>{t('Tüm görselleri kartvizit olarak tara','Scan all images as cards')}</button>}
 {items.map(i=><article key={i.id} className="panel screen-flow"><strong style={{overflowWrap:'anywhere'}}>{i.name}</strong><p>{i.kind} · {Math.ceil((i.blob?.size??new Blob([i.text??'']).size)/1024)} KiB</p>
 {i.text&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{i.text.slice(0,500)}</pre>}
 <div className="actions">
 {(i.kind==='image'?[['ocr',t('Kartvizit olarak tara','Scan as business card')],...(/\.hei[cf]$/i.test(i.name)?[]:[['qr',t('QR kodu oku','Read QR code')]])]:i.kind==='bridge'?[['bridge',t('Rehber Köprüsü’nde aç','Open in Contact Bridge')]]:i.kind==='json'?[['json',t('JSON yedeğini incele','Review JSON backup')]]:i.kind==='vault'?[['vault',t('Uygulama kasasında aç','Open in application vault')],['contacts-vault',t('Rehber kasasında aç','Open in contacts vault')]]:[['text',t('Metinden kişi oluştur','Create contact from text')]]).map(([action,label])=><button key={action} disabled={busy||blocked} onClick={()=>void act([i.id],action as Handoff)}>{label}</button>)}
 <button disabled={busy} onClick={()=>void act([i.id])}>{t('İçeriği sil','Discard content')}</button></div></article>)}
 {items.length>0&&<button disabled={busy} onClick={()=>void act(items.map(i=>i.id))}>{t('Tüm gelen içerikleri temizle','Clear all incoming content')}</button>}
 </section>
}
