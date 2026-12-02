import {PlatformHelp} from './IncomingContent'
import {useEffect,useRef} from 'react'
import {Discovery} from './Discovery'
import {BackupVault} from './BackupVault'
import { useState } from 'react'
import { Database, Download, HardDrive, ShieldCheck, Smartphone, SlidersHorizontal, Trash2, Upload } from 'lucide-react'
import type { Settings as SettingsData,Translate } from '../i18n'
import { readFullRestoreFile, restoreFull } from '../services/export'
import { ClaudeTransfer } from './ClaudeTransfer'
import { ScanPerformance } from './ScanPerformance'
import { Dialog } from './Dialog'
import { BackupControls,StorageControls,type useBackup } from './Backup'
import { previewRestore } from '../services/backup'
import type { Card } from '../services/cards'

export function Settings({discover,showIntro,data,backupState,t,value,change,prepare,ocrStatus,ocrState,onExport,onDelete,notify,incomingFile,incomingVault,onIncomingConsumed}:{onIncomingConsumed?:()=>void;incomingFile?:File;incomingVault?:File;discover:(page:'archive'|'bridge'|'personal'|'networking'|'insights')=>void;showIntro:()=>void;data:Card[];backupState:ReturnType<typeof useBackup>;t:Translate;value:SettingsData;change:(value:SettingsData)=>void;prepare:()=>void;ocrStatus:string;ocrState:'idle'|'loading'|'ready';onExport:()=>void;onDelete:()=>void;notify:(message:string)=>void}) {
  const [importing,setImporting]=useState(false)
  const [restoreError,setRestoreError]=useState('')
  const [pending,setPending]=useState<{name:string;records:Awaited<ReturnType<typeof readFullRestoreFile>>['records'];personal:Awaited<ReturnType<typeof readFullRestoreFile>>['personal'];network:Awaited<ReturnType<typeof readFullRestoreFile>>['network'];tools:Awaited<ReturnType<typeof readFullRestoreFile>>['tools'];opener:HTMLElement;added:number;skipped:number;preserved:number}>()
  async function read(file:File|undefined,opener:HTMLElement){
    if(!file)return
    setRestoreError('')
    setImporting(true)
    try{const {records,personal,network,tools}=await readFullRestoreFile(file);setPending({name:file.name,records,personal,network,tools,opener,...await previewRestore(records)})}
    catch{setRestoreError(t('Yedek açılamadı. Geçerli bir Kartvizit JSON dosyası seçin (en fazla 50 MB).','Could not restore. Select a valid Kartvizit JSON backup (up to 50 MB).'))}
    finally{setImporting(false)}
  }
  const restoreOpener=useRef<HTMLDivElement>(null),incomingHandled=useRef(false)
  useEffect(()=>{if(incomingFile&&restoreOpener.current&&!incomingHandled.current){incomingHandled.current=true;void read(incomingFile,restoreOpener.current);onIncomingConsumed?.()}},[incomingFile])
  async function commitRestore(){
    if(!pending||importing)return
    setRestoreError('')
    setImporting(true)
    try{
      const result=await restoreFull(pending.records,pending.personal,pending.network,pending.tools)
      setPending(undefined)
      notify(t(`${result.added} kayıt eklendi, ${result.skipped} mevcut kayıt korundu.`,`${result.added} records added, ${result.skipped} existing records preserved.`)+(pending.personal.length?t(` Kişisel kartvizit: ${result.personalAdded} eklendi, ${result.personalSkipped} korundu.`,` Personal cards: ${result.personalAdded} added, ${result.personalSkipped} preserved.`):'')+(pending.network.length?t(` İletişim kayıtları: ${result.networkAdded??0} eklendi, ${result.networkSkipped??0} atlandı.`,` Networking records: ${result.networkAdded??0} added, ${result.networkSkipped??0} skipped.`):'')+(pending.tools.length?t(` Arşiv araçları: ${result.toolAdded??0} eklendi, ${result.toolSkipped??0} atlandı.`,` Archive tools: ${result.toolAdded??0} added, ${result.toolSkipped??0} skipped.`):''))
    }catch{setRestoreError(t('Yedek geri yüklenemedi. Cihaz depolama alanını kontrol edin.','Could not restore the backup. Check device storage.'))}
    finally{setImporting(false)}
  }
  return <section className="screen-flow settings-screen">
    <div className="page-heading"><h1>{t('Ayarlar','Settings')}</h1></div>
    <div className="settings-grid"><Discovery t={t} discover={discover}/>
    <div className="panel screen-flow">
      <h2><SlidersHorizontal/>{t('Uygulama tercihleri','Preferences')}</h2>
      <div className="form-grid">
        <label>{t('Tema','Theme')}<select aria-label={t('Tema','Theme')} value={value.theme} onChange={e=>change({...value,theme:e.target.value as SettingsData['theme']})}><option value="system">{t('Sistem','System')}</option><option value="light">{t('Açık','Light')}</option><option value="dark">{t('Koyu','Dark')}</option></select></label>
        <label>{t('Arayüz dili','Interface language')}<select aria-label={t('Arayüz dili','Interface language')} value={value.language} onChange={e=>change({...value,language:e.target.value as SettingsData['language']})}><option value="tr">Türkçe</option><option value="en">English</option></select></label>
        <label>{t('Varsayılan OCR dili','Default OCR language')}<select aria-label={t('Varsayılan OCR dili','Default OCR language')} value={value.ocr} onChange={e=>change({...value,ocr:e.target.value as SettingsData['ocr']})}><option value="tur+eng">Türkçe + English</option><option value="tur">Türkçe</option><option value="eng">English</option></select></label>
        <label className="check"><input type="checkbox" checked={value.photos} onChange={e=>change({...value,photos:e.target.checked})}/>{t('Yeni taramaların fotoğrafını sakla','Keep photos of new scans')}</label>
      </div>
    </div>
    <div className="panel screen-flow settings-ocr">
      <h2><HardDrive/>{t('Çevrimdışı tarama','Offline scanning')}</h2>
      <p className="scan-status" data-state={ocrState} role="status">{ocrStatus}</p>
      <div className="actions"><button onClick={prepare} disabled={ocrState!=='idle'}><Download/>{t('OCR kaynaklarını indir','Download OCR resources')}</button></div>
    </div>
    <div className="panel screen-flow">
      <h2><Database/>{t('Veri ve yedekleme','Data and backup')}</h2>
      <p>{t('JSON yedeğini cihaz dışında saklayın. Tam yedek kişisel kartvizitlerin gizli alanlarını, görsellerini ve görüşme notlarını da içerir. İçe aktarma mevcut kayıtları korur.','Keep a JSON backup outside this device. Full backups include hidden personal card fields, images and interaction notes. Importing preserves existing records.')}</p>
      <BackupControls data={data} state={backupState} t={t}/>
      <div ref={restoreOpener} tabIndex={-1}><BackupVault t={t} incomingFile={incomingVault} onIncomingConsumed={onIncomingConsumed}/></div><PlatformHelp t={t}/>
      <StorageControls t={t}/>
      <div className="actions"><button onClick={onExport}><Download/>{t('Dışa aktar ve yedekle','Export and back up')}</button><label className="button file-button"><Upload/>{t('Yedeği geri yükle','Restore backup')}<input disabled={importing} type="file" accept=".json,application/json" aria-label={t('Yedek dosyası','Backup file')} onChange={e=>{void read(e.currentTarget.files?.[0],e.currentTarget);e.currentTarget.value=''}}/></label><button className="danger" onClick={onDelete}><Trash2/>{t('Tüm kayıtları sil','Delete all cards')}</button></div>
      {importing&&!pending&&<p role="status">{t('Yedek okunuyor…','Reading backup…')}</p>}
      {restoreError&&!pending&&<p className="notice" role="alert">{restoreError}</p>}
    </div>
    <details className="panel"><summary>{t('Tarama performansı ve teknik bilgiler','Scan performance and technical information')}</summary><ScanPerformance t={t}/></details>
    <div className="panel screen-flow"><button onClick={showIntro}>{t('İlk kullanım rehberi','Getting started guide')}</button></div>
    <details className="panel"><summary>{t('Claude ile aktarım','Claude transfer')}</summary><ClaudeTransfer t={t} notify={notify} setup/></details>
    <div className="panel screen-flow">
      <h2><Smartphone/>{t('Ana ekrana ekle','Add to Home Screen')}</h2>
      <p><strong>iPhone Safari</strong> · {t('Paylaş menüsünü açın, Ana Ekrana Ekle seçeneğine ve Ekle’ye dokunun.','Open Share, choose Add to Home Screen, then tap Add.')}</p>
      <p><strong>Android Chrome</strong> · {t('Üç nokta menüsünden Uygulamayı yükle veya Ana ekrana ekle seçeneğini kullanın.','In the three-dot menu, choose Install app or Add to Home screen.')}</p>
    </div>
    <div className="panel screen-flow">
      <h2><ShieldCheck/>{t('Gizlilik ve lisanslar','Privacy and licenses')}</h2>
      <p>{t('Kartvizitler, OCR metinleri ve isteğe bağlı fotoğraflar bu tarayıcının IndexedDB alanında saklanır. OCR cihazda çalışır. Takip ve reklam yoktur. Cihazlar arası senkronizasyon yapılmaz. Tarayıcı verileri temizlendiğinde veya işletim sistemi yer açtığında arşiv silinebilir.','Cards, OCR text and optional photos are stored in this browser’s IndexedDB. OCR runs on your device. There is no tracking or advertising. Data does not sync across devices. Clearing browsing data or storage eviction may erase the archive.')}</p>
      <div className="actions"><a className="button" href={import.meta.env.BASE_URL+'privacy.html'}>{t('Gizlilik politikası','Privacy policy')}</a><a className="button" href={import.meta.env.BASE_URL+'licenses.txt'}>{t('Açık kaynak lisansları','Open-source licenses')}</a></div>
    </div>
    </div>
    {pending&&<Dialog title={t('Yedeği incele','Review backup')} opener={pending.opener} close={()=>{if(!importing)setPending(undefined)}}>
      <p className="backup-summary"><strong>{pending.name}</strong><span>{pending.records.length} {t('kartvizit bulundu','cards found')}</span></p>
      <p>{pending.added} {t('yeni kayıt eklenecek','new records will be added')} · {pending.skipped} {t('eşleşen kimlik korunacak','matching IDs will be preserved')}</p>
      <p>{t(`${pending.preserved} mevcut arşiv kaydının tamamı korunacak.`,`All ${pending.preserved} existing archive records will be preserved.`)}</p>
      {!!pending.personal.length&&<p>{pending.personal.length} {t('kişisel kartvizit bulundu; mevcut kimlikler korunur.','personal cards found; existing IDs are preserved.')}</p>}
      {!!pending.network.length&&<p>{pending.network.length} {t('iletişim kaydı; mevcut kimlikler ve geçerli ilişkiler korunur.','networking records; existing IDs and valid relationships are preserved.')}</p>}
      {!pending.records.length&&!pending.personal.length&&!pending.network.length&&<p>{t('Bu yedek boş; arşiv değişmeyecek.','This backup is empty; the archive will not change.')}</p>}
      <p>{t('Mevcut kayıtlar korunur. Yalnızca yeni kartvizitler eklenir.','Existing records are kept. Only new cards are added.')}</p>
      {restoreError&&<p className="notice" role="alert">{restoreError}</p>}
      <div className="actions"><button disabled={importing} onClick={()=>setPending(undefined)}>{t('İptal','Cancel')}</button><button className="primary" disabled={importing} onClick={()=>void commitRestore()}>{importing?t('Geri yükleniyor…','Restoring…'):t('Geri yüklemeyi onayla','Confirm restore')}</button></div>
    </Dialog>}
  </section>
}

