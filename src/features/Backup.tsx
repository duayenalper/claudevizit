import { useEffect,useState } from 'react'
import { liveQuery } from 'dexie'
import { personalCards } from '../services/my-card-store'
import type { PersonalCard } from '../services/my-card-contract'
import type { Card } from '../services/cards'
import type { Translate } from '../i18n'
import { backupMeta,backupChanges,createBackup,fingerprint,reminderDefaults,saveReminder,shouldRemind,snoozeReminder,type BackupSnapshot,type ReminderPreferences } from '../services/backup'
import { storageStatus,requestPersistence } from '../services/storage'

export function useBackup(data:Card[],ready:boolean){
  const [meta,setMeta]=useState<{snapshot?:BackupSnapshot;preferences:ReminderPreferences}>()
  const [personal,setPersonal]=useState<PersonalCard[]>()
  const [current,setCurrent]=useState<{data:Card[];personal:PersonalCard[];hashes:Record<string,string>}>()
  const [error,setError]=useState(false)
  useEffect(()=>{
    const sub=liveQuery(()=>backupMeta.toArray()).subscribe({next:rows=>setMeta({snapshot:rows.find(r=>r.id==='snapshot')?.snapshot,preferences:rows.find(r=>r.id==='preferences')?.preferences??reminderDefaults}),error:()=>setError(true)})
    return()=>sub.unsubscribe()
  },[])
  useEffect(()=>{const sub=liveQuery(()=>personalCards.toArray()).subscribe({next:setPersonal,error:()=>setError(true)});return()=>sub.unsubscribe()},[])
  useEffect(()=>{
    let active=true
    if(ready&&personal)void fingerprint(data,personal).then(hashes=>{if(active)setCurrent({data,personal,hashes})}).catch(()=>{if(active)setError(true)})
    return()=>{active=false}
  },[data,personal,ready])
  const hashes=current?.data===data&&current.personal===personal?current.hashes:undefined
  return {meta,hashes,error,personal,ready:ready&&!!meta&&!!personal}
}
type State=ReturnType<typeof useBackup>
export function BackupControls({data,state,t,compact=false}:{data:Card[];state:State;t:Translate;compact?:boolean}){
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [clock,setClock]=useState(Date.now)
  useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),60000);return()=>clearInterval(timer)},[])
  useEffect(()=>{if(!compact||!message||busy)return;const timer=setTimeout(()=>setMessage(''),5500);return()=>clearTimeout(timer)},[compact,message,busy])
  const snapshot=state.meta?.snapshot
  const changes=state.hashes?backupChanges(state.hashes,snapshot):undefined
  const prefs=state.meta?.preferences??reminderDefaults
  const remind=!!state.hashes&&!!state.meta&&shouldRemind(state.hashes,snapshot,prefs,clock)
  async function run(share:boolean){
    setBusy(true);setMessage(t('Yedek hazırlanıyor…','Preparing backup…'))
    try{
      const result=await createBackup(data,share,state.personal??[])
      setMessage(result==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):result==='shared'?t('Yedek oluşturuldu; paylaşım işlemi tamamlandı. Alıcıya ulaştığı doğrulanamaz.','Backup created; sharing completed. Receipt cannot be verified.'):t('Yedek oluşturuldu; indirme başlatıldı. Dosyayı güvenli bir yerde saklayın.','Backup created; download started. Keep the file somewhere safe.'))
    }catch{setMessage(t('Yedekleme tamamlanamadı. Dosya ve depolama durumunu kontrol edin.','Backup could not be completed. Check the file and storage.'))}
    finally{setBusy(false)}
  }
  async function preference(next:ReminderPreferences){
    try{await saveReminder(next);setMessage(t('Hatırlatma tercihi kaydedildi.','Reminder preference saved.'))}
    catch{setMessage(t('Tercih kaydedilemedi.','Could not save preference.'))}
  }
  if(compact&&!remind&&!busy&&!message)return null
  return <div className={compact?'panel screen-flow':'screen-flow'}>
    {!compact&&<>
      <p role="status">{state.error?t('Yedekleme durumu okunamadı.','Could not read backup status.'):!state.ready||!changes?t('Arşiv kontrol ediliyor…','Checking archive…'):!snapshot?t('Henüz yedek oluşturulmadı.','No backup created yet.'):changes.changed?t('Son yedekten sonra arşiviniz değişti.','Your archive has changed since the last backup.'):t('Yedek oluşturuldu.','Backup created.')}</p>
      <p>{t('Son yedek','Last backup')}: {snapshot?new Date(snapshot.date).toLocaleString(t('tr-TR','en-US')):'—'} · {t('Yedekteki kartvizit','Cards in backup')}: {snapshot?Object.keys(snapshot.fingerprints).filter(k=>!k.startsWith('personal:')).length:'—'}</p>
      <p>{t('Mevcut kartvizit','Current cards')}: {state.ready?data.length:'—'}</p>
      {snapshot&&changes&&<p>{t('Eklenen','Added')}: {changes.added} · {t('Değiştirilen','Edited')}: {changes.edited} · {t('Silinen','Deleted')}: {changes.deleted}</p>}
      <p>{t('Kişisel kartvizitler','Personal business cards')}: {state.personal?.length??'—'} · {t('Son yedekte','In last backup')}: {snapshot?Object.keys(snapshot.fingerprints).filter(k=>k.startsWith('personal:')).length:'—'}</p>
      {state.ready&&!data.length&&!state.personal?.length&&<p>{t('Arşiv boş. Boş bir JSON yedeği oluşturabilirsiniz.','Archive is empty. You can create an empty JSON backup.')}</p>}
    </>}
    {remind&&<p>{t('Yeni bir yedek oluşturmanız öneriliyor.','Creating a new backup is recommended.')}</p>}
    <div className="actions">
      {(!compact||remind)&&<button className="primary" disabled={busy||!state.ready||state.error} onClick={()=>void run(false)}>{compact?t('Şimdi yedekle','Back up now'):t('Yedek oluştur','Create backup')} ({data.length+(state.personal?.length??0)})</button>}
      {!compact&&<button disabled={busy||!state.ready||state.error} onClick={()=>void run(true)}>{t('Yedeği paylaş','Share backup')}</button>}
      {remind&&<><button onClick={()=>void preference(snoozeReminder())}>{t('Daha sonra hatırlat','Remind later')}</button><button onClick={()=>void preference({enabled:false,snoozedUntil:0})}>{t('Hatırlatıcıyı kapat','Turn off reminders')}</button></>}
    </div>
    {!compact&&<label className="check"><input type="checkbox" checked={prefs.enabled} disabled={!state.meta} onChange={e=>void preference({enabled:e.target.checked,snoozedUntil:0})}/>{t('Yedekleme hatırlatıcıları','Backup reminders')}</label>}
    {message&&<p role="status">{message}</p>}
  </div>
}
export function StorageControls({t}:{t:Translate}){
  const [status,setStatus]=useState<Awaited<ReturnType<typeof storageStatus>>>()
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{void storageStatus().then(setStatus)},[])
  const size=(n:number|undefined)=>n===undefined?'—':(n/1048576).toFixed(1)+' MB'
  return <div className="screen-flow">
    <h3>{t('Depolama durumu','Storage status')}</h3>
    <p>{t('Bu site adresinin tahmini kullanımı / kapasitesi (arşiv ve önbellek dahil)','Estimated origin usage / quota (including archive and cache)')}: {size(status?.usage)} / {size(status?.quota)}</p>
    <p>{t('Kalıcı depolama','Persistent storage')}: {!status?'—':status.persisted===true?t('Etkin','Active'):!status.supported?t('Desteklenmiyor','Unsupported'):status.persisted===false?t('Etkin değil','Not active'):t('Bilinmiyor','Unknown')}</p>
    {status?.quota&&status.usage!==undefined&&status.usage/status.quota>=0.8?<p role="status">{t('Depolama alanı azalıyor. Yedek oluşturun.','Storage is running low. Create a backup.')}</p>:null}
    {status?.supported&&status.persisted!==true&&<button disabled={busy} onClick={()=>{setBusy(true);void requestPersistence().then(async granted=>{setMessage(granted?t('Kalıcı depolama izni verildi.','Persistent storage granted.'):t('Kalıcı depolama izni verilmedi.','Persistent storage not granted.'));setStatus(await storageStatus())}).finally(()=>setBusy(false))}}>{t('Kalıcı depolama iste','Request persistent storage')}</button>}
    {message&&<p role="status">{message}</p>}
    <p>{t('Bu değerler tüm tarayıcı profilinin değil, aynı origin için bildirilen yaklaşık değerlerdir.','These are approximate estimates for this origin, not the entire browser profile.')}</p>
    <p>{t('Kalıcı depolama, cihaz sıfırlama veya tarayıcı verilerini silmeye karşı koruma sağlamaz.','Persistent storage does not protect against device reset or clearing browser data.')}</p>
  </div>
}
