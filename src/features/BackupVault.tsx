import {useEffect,useRef,useState} from 'react'
import type {Translate} from '../i18n'
import {applicationPayload,contactsPayload,decodePayload,type Scope} from '../services/vault-format'
import {readVaultSnapshot,fingerprint,recordBackupFingerprint,previewRestore} from '../services/backup'
import {vaultPlainLimit} from '../services/vault-limits'
import {restoreFull,deliver} from '../services/export'
type Decoded=ReturnType<typeof decodePayload>
type Result={ok:true;blob:Blob;originalSize:number}|{ok:true;decoded:Decoded}|{ok:false;error:string}
type Ready={file:File;originalSize:number;snapshot?:{date:Date;hashes:Record<string,string>}}
export function BackupVault({t,contacts,onContacts,incomingFile,onIncomingConsumed}:{t:Translate;incomingFile?:File;onIncomingConsumed?:()=>void;contacts?:()=>Promise<string>;onContacts?:(decoded:Extract<Decoded,{kind:'contacts'}>)=>boolean}){
 const [vaultOpen,setVaultOpen]=useState(!!incomingFile)
 const [scope,setScope]=useState<Scope>('full'),[password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[visible,setVisible]=useState(false)
 const [file,setFile]=useState<File|undefined>(incomingFile),[ready,setReady]=useState<Ready>(),[decoded,setDecoded]=useState<Decoded>(),[busy,setBusy]=useState(false),[stage,setStage]=useState(''),[message,setMessage]=useState('')
 const [preview,setPreview]=useState<Awaited<ReturnType<typeof previewRestore>>>()
 const worker=useRef<Worker|undefined>(undefined),generation=useRef(0)
 useEffect(()=>()=>{generation.current++;worker.current?.terminate()},[])
 useEffect(()=>{if(incomingFile)onIncomingConsumed?.()},[incomingFile])
 const resetSecrets=()=>{setPassword('');setConfirm('');setVisible(false)}
 function cancel(){generation.current++;worker.current?.terminate();worker.current=undefined;setBusy(false);setStage('');resetSecrets();setDecoded(undefined);setPreview(undefined);setReady(undefined);setMessage(t('İşlem iptal edildi; veri yazılmadı.','Operation cancelled; no data written.'))}
 const errorMessage=(error:string)=>error==='empty'?t('Önce rehberden en az bir kişi seçin.','Select at least one contact first.'):error==='authentication'?t('Parola yanlış veya dosyanın bütünlüğü bozulmuş.','Incorrect password or damaged file.'):error==='size'?t('Kasa boyut sınırı aşıldı. Hafif yedek veya daha küçük rehber deneyin.','Vault size limit exceeded. Try a light backup or smaller contacts file.'):t('Kasa okunamadı veya desteklenmeyen biçim.','Invalid or unsupported vault.')
 function launch(input:unknown,token:number,callback:(r:Result)=>Promise<void>){
  const w=new Worker(new URL('../services/vault-worker.ts',import.meta.url),{type:'module'});worker.current=w
  const finish=()=>{w.terminate();if(worker.current===w)worker.current=undefined}
  w.onmessage=async(e:MessageEvent<Result|{stage:string}>)=>{
   if(generation.current!==token){finish();return}
   if('stage' in e.data){setStage(e.data.stage);return}
   finish();try{await callback(e.data)}catch{if(generation.current===token)setMessage(errorMessage('format'))}finally{if(generation.current===token){setBusy(false);setStage('')}}
  }
  w.onerror=()=>{finish();if(generation.current===token){setBusy(false);setStage('');setMessage(errorMessage('format'))}}
  w.postMessage(input);resetSecrets()
 }
 async function create(){
  if(busy||password.length<12||password!==confirm)return
  const token=++generation.current,date=new Date(),pass=password;setBusy(true);setStage('prepare');setReady(undefined);setDecoded(undefined);setMessage('')
  try{
   const snapshot=contacts?undefined:await readVaultSnapshot(scope,vaultPlainLimit)
   const payload=contacts?contactsPayload(await contacts(),date):applicationPayload(snapshot!,scope,date)
   if(generation.current!==token)return
   const hashes=snapshot&&scope==='full'?await fingerprint(snapshot.data,snapshot.personal,snapshot.network,snapshot.tools):undefined
   if(generation.current!==token)return
   launch({action:'seal',payload,password:pass},token,async r=>{
    if(!r.ok){setMessage(errorMessage(r.error));return}
    if(!('blob' in r))throw new Error('format')
    setReady({file:new File([r.blob],'claudevizit-'+(contacts?'rehber':'kasa')+'-'+date.toISOString().replace(/[:.]/g,'-')+'.cvault',{type:'application/octet-stream'}),originalSize:r.originalSize,snapshot:hashes?{date,hashes}:undefined})
    setMessage(t('Şifreli dosya hazır. İndirin veya paylaşın.','Encrypted file ready. Download or share it.'))
   })
  }catch(error){if(generation.current===token){setBusy(false);setStage('');resetSecrets();setMessage(errorMessage(error instanceof Error?error.message:'format'))}}
 }
 async function open(){
  if(!file||!password||busy)return
  const token=++generation.current;setBusy(true);setStage('prepare');setDecoded(undefined);setReady(undefined);setPreview(undefined);setMessage('')
  try{launch({action:'open',file,password},token,async r=>{
   if(!r.ok){setMessage(errorMessage(r.error));return}
   if(!('decoded' in r))throw new Error('format')
   const value=r.decoded
   if((!!contacts)!==(value.kind==='contacts')){setMessage(t('Bu kasa diğer veri türüne ait. Rehber kasasını Rehber Köprüsü’nde, uygulama kasasını Ayarlar’da açın.','Wrong vault type. Open contacts vaults in Contact Bridge and application vaults in Settings.'));return}
   const info=value.kind==='application'?await previewRestore(value.records):undefined
   if(generation.current!==token)return
   setDecoded(value);setPreview(info);setMessage(t('Bütünlük ve veri biçimi doğrulandı. Henüz veri yazılmadı.','Integrity and data format verified. Nothing has been written.'))
  })}catch{setBusy(false);setStage('');resetSecrets();setMessage(errorMessage('format'))}
 }
 async function send(share:boolean){
  if(!ready||busy)return;setBusy(true)
  try{const result=await deliver(ready.file,share);if(result==='cancelled'){setMessage(t('Paylaşım iptal edildi.','Sharing cancelled.'));return}
   if(ready.snapshot)await recordBackupFingerprint(ready.snapshot.date,ready.snapshot.hashes)
   setMessage(t('İndirme veya sistem paylaşımı başlatıldı. Dosyanın ulaştığı doğrulanamaz.','Download or system sharing started. Delivery cannot be verified.'))
  }catch{setMessage(t('Dosya veya yedek durumu kaydedilemedi.','Could not save file or backup status.'))}finally{setBusy(false)}
 }
 async function restore(){
  if(decoded?.kind!=='application'||busy)return
  setBusy(true);setStage('restore')
  try{const result=await restoreFull(decoded.records,decoded.personal,decoded.network,decoded.tools);setDecoded(undefined);setPreview(undefined);setMessage(t('Geri yükleme tamamlandı.','Restore completed.')+' '+result.added+' '+t('kişi eklendi','contacts added')+' · '+result.skipped+' '+t('mevcut kişi korundu','existing contacts kept')+' · '+result.personalAdded+' '+t('kişisel kartvizit eklendi','personal cards added')+' · '+(result.networkAdded??0)+' '+t('iletişim kaydı eklendi','network records added')+' · '+(result.toolAdded??0)+' '+t('arşiv aracı kaydı eklendi','archive tool records added'))}
  catch{setMessage(t('Geri yükleme başarısız; kısmi yazma yapılmadı.','Restore failed; no partial write was committed.'))}
  finally{setBusy(false);setStage('')}
 }
 const stageLabels:Record<string,string>={prepare:t('Veriler hazırlanıyor…','Preparing data…'),compress:t('Sıkıştırılıyor…','Compressing…'),encrypt:t('Şifreleniyor…','Encrypting…'),decrypt:t('Şifre çözülüyor…','Decrypting…'),expand:t('Arşiv açılıyor…','Expanding archive…'),restore:t('Geri yükleniyor…','Restoring…')}
 return <details className="panel screen-flow" open={vaultOpen} onToggle={e=>{setVaultOpen(e.currentTarget.open);if(!e.currentTarget.open){resetSecrets();if(!busy){setDecoded(undefined);setPreview(undefined);setReady(undefined);setFile(undefined)}}}}><summary><strong>{contacts?t('Şifreli rehber kasası','Encrypted contacts vault'):t('Yedekleme Kasası','Backup Vault')}</strong></summary>
 <p>{t('Standart JSON ve VCF şifrelenmemiştir. Kasa yalnızca dışa aktarılan dosyayı korur; yerel veritabanını kilitlemez. Parola kurtarma yoktur. Dosyayı ve parolayı ayrı güvenli yerlerde saklayın. Cihazı sıfırlamadan önce kasayı açıp doğrulayın ve başka cihazdan erişebildiğinizden emin olun.','Standard JSON and VCF are unencrypted. Vault protects exported files only, not the local database. No password recovery. Keep file and password separately in safe locations. Before resetting your device, open and verify the vault and ensure it is accessible from another device.')}</p>
 <p>{t('Kasa açılmış veri sınırı 64 MiB, şifreli dosya sınırı 68 MiB, rehber VCF sınırı 50 MiB. Fiziksel mobil cihaz sınırları henüz doğrulanmadı.','Vault expanded data limit 64 MiB, encrypted file limit 68 MiB, contacts VCF limit 50 MiB. Physical mobile limits are not yet verified.')}</p>
 {!contacts&&<label>{t('Kasa kapsamı','Vault scope')}<select value={scope} disabled={busy} onChange={e=>setScope(e.target.value as Scope)}><option value="full">{t('Tam — görseller dahil','Full — includes images')}</option><option value="light">{t('Hafif — görseller hariç','Light — excludes images')}</option></select></label>}
 <label>{t('Kasa parolası','Vault password')}<input type={visible?'text':'password'} autoComplete="off" maxLength={1024} disabled={busy} value={password} onChange={e=>setPassword(e.target.value)}/></label>
 <label>{t('Yeni kasa parola doğrulama','Confirm new vault password')}<input type={visible?'text':'password'} autoComplete="off" maxLength={1024} disabled={busy} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>
 <label className="check"><input type="checkbox" checked={visible} disabled={busy} onChange={e=>setVisible(e.target.checked)}/>{t('Parolayı göster','Show password')}</label>
 <p>{t('Yeni kasa için en az 12 karakter; uzun bir parola cümlesi önerilir.','At least 12 characters for new vaults; a long passphrase is recommended.')}</p>
 <button disabled={busy||password.length<12||password!==confirm} onClick={()=>void create()}>{t('Şifreli kasa oluştur','Create encrypted vault')}</button>
 <label className="button file-button">{t('Kasa dosyası seç','Choose vault file')}<input aria-label={t('Kasa dosyası','Vault file')} type="file" accept=".cvault" disabled={busy} onChange={e=>{setFile(e.currentTarget.files?.[0]);setDecoded(undefined);setPreview(undefined);e.currentTarget.value=''}}/></label>
 {file&&<p>{file.name} · {(file.size/1048576).toFixed(2)} MiB</p>}
 <button disabled={busy||!file||!password} onClick={()=>void open()}>{t('Kasayı aç ve doğrula','Open and verify vault')}</button>
 {busy&&<p role="status">{stageLabels[stage]}</p>}{busy&&stage!=='restore'&&stage!==''&&<button onClick={cancel}>{t('Kasa işlemini iptal et','Cancel vault operation')}</button>}
 {ready&&<div className="screen-flow"><p>{ready.file.name} · {(ready.file.size/1048576).toFixed(2)} MiB · {t('Özgün veri','Original data')}: {(ready.originalSize/1048576).toFixed(2)} MiB</p><div className="actions"><button disabled={busy} onClick={()=>void send(false)}>{t('Kasayı indir','Download vault')}</button><button disabled={busy} onClick={()=>void send(true)}>{t('Kasayı paylaş','Share vault')}</button><button disabled={busy} onClick={()=>setReady(undefined)}>{t('Dosyayı bırak','Discard file')}</button></div></div>}
 {decoded&&<div className="screen-flow"><h3>{t('Kasa önizleme','Vault preview')}</h3><p>{new Date(decoded.createdAt).toLocaleString()} · {decoded.appVersion} · {decoded.scope==='full'?t('Tam','Full'):t('Hafif','Light')}</p>
 {decoded.kind==='application'?<><p>{decoded.records.length} {t('kişi','contacts')} · {decoded.records.reduce((n,c)=>n+(c.photos?.length??0),0)+decoded.personal.reduce((n,p)=>n+Number(!!p.profileImage)+Number(!!p.companyLogo),0)+decoded.tools.reduce((n,r)=>n+(r.kind==='trash'?(r.card.photos?.length??0):0),0)} {t('görsel','images')} · {decoded.personal.length} {t('kişisel kartvizit','personal cards')} · {decoded.network.filter(r=>r.kind==='follow').length} {t('takip','follow-ups')} · {decoded.network.filter(r=>r.kind==='event').length} {t('etkinlik','events')} · {decoded.tools.filter(r=>r.kind==='trash').length} {t('çöp kutusu','trash')}</p><p>{preview?.added??0} {t('eklenecek','to add')} · {preview?.skipped??0} {t('eşleşen kimlik korunacak','matching IDs preserved')} · {preview?.preserved??0} {t('mevcut kayıt korunacak','existing contacts kept')}</p><button disabled={busy} onClick={()=>void restore()}>{t('Kasa geri yüklemesini onayla','Confirm vault restore')}</button></>:<><p>{decoded.parsed.contacts.length} {t('geçici rehber kişisi','temporary contacts')}</p><button disabled={busy} onClick={()=>{if(onContacts?.(decoded))setDecoded(undefined)}}>{t('Rehber çalışma alanına aç','Open in contacts workspace')}</button></>}
 <button disabled={busy} onClick={()=>{setDecoded(undefined);setPreview(undefined)}}>{t('Önizlemeyi kapat','Close preview')}</button></div>}
 {message&&<p role="status">{message}</p>}
 </details>
}
