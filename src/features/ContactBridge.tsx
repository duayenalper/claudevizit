import {picker,pickerFields,type ContactField} from '../services/platform-capabilities'
import {pickedContacts} from '../services/contact-picker'
import {BackupVault} from './BackupVault'
import {health,standardize,correctionsOf} from '../services/contact-health'
import {useEffect,useMemo,useRef,useState} from 'react'
import type {Translate} from '../i18n'
import {labelOf,matches,type Card} from '../services/cards'
import {normalizeOriginalVcf,bridgeFile,bridgeLimits,candidateIndex,mapRows,mappingFields,matchReason,mergeContact,proposeMapping,type Contact,type Mapping} from '../services/contact-bridge'
import {checkBridgeFile,type BridgeInput} from '../services/bridge-reader'
import {importBridge,type Decision} from '../services/bridge-archive'
import {deliver,type Format} from '../services/file-contract'
import {Dialog} from './Dialog'
const labels:Record<Mapping,[string,string]>={ignore:['Yok say','Ignore'],firstName:['Ad','First name'],lastName:['Soyad','Last name'],fullName:['Tam ad','Full name'],company:['Şirket','Company'],department:['Departman','Department'],jobTitle:['Unvan','Job title'],phone:['Telefon','Phone'],workPhone:['İş telefonu','Work phone'],mobilePhone:['Cep telefonu','Mobile phone'],email:['E-posta','Email'],website:['Web sitesi','Website'],street:['Adres','Address'],city:['Şehir','City'],country:['Ülke','Country'],postalCode:['Posta kodu','Postal code'],notes:['Notlar','Notes'],tags:['Etiketler','Tags']}
export function ContactBridge({t,archive,incomingFile,incomingVault,onIncomingConsumed}:{onIncomingConsumed?:()=>void;t:Translate;archive:Card[];incomingFile?:File;incomingVault?:File}){
  const [fields,setFields]=useState<ContactField[]>([])
  const [healthOpen,setHealthOpen]=useState(false)
  const [contacts,setContacts]=useState<Contact[]>([])
  const [selected,setSelected]=useState<Set<string>>(new Set())
  const [pending,setPending]=useState<Extract<BridgeInput,{sheets:unknown}>>()
  const [sheet,setSheet]=useState(0)
  const [header,setHeader]=useState(true)
  const [mapping,setMapping]=useState<Mapping[]>([])
  const [files,setFiles]=useState<string[]>([])
  const [total,setTotal]=useState(0)
  const [invalid,setInvalid]=useState(0)
  const [query,setQuery]=useState('')
  const [page,setPage]=useState(0)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [mode,setMode]=useState<'move'|'archive'>('move')
  const [scenario,setScenario]=useState('general')
  const [shareFormat,setShareFormat]=useState<Format>('vcf')
  const [decisions,setDecisions]=useState<Record<string,Decision>>({})
  const [confirm,setConfirm]=useState(false)
  const [mergePending,setMergePending]=useState<{old:Contact;next:Contact}>()
  const worker=useRef<Worker|null>(null)
  const fileBytes=useRef(0)
  const currentBytes=useRef(0)
  useEffect(()=>()=>worker.current?.terminate(),[])
  const archiveFind=useMemo(()=>candidateIndex(archive.map(card=>({card,source:'vcf',warnings:[]}))),[archive])
  const fileFind=useMemo(()=>candidateIndex(contacts),[contacts])
  const archiveMatches=useMemo(()=>new Map(contacts.map(c=>[c.card.id,archiveFind(c)])),[contacts,archiveFind])
  const fileMatches=useMemo(()=>new Map(contacts.map(c=>[c.card.id,fileFind(c)])),[contacts,fileFind])
  const filtered=useMemo(()=>contacts.filter(c=>!query||matches(c.card,query)),[contacts,query])
  const chosen=contacts.filter(c=>selected.has(c.card.id))
  const healthReport=useMemo(()=>healthOpen?health(contacts.map(c=>c.card)):undefined,[healthOpen,contacts])
  const warnings=useMemo(()=>[...new Set(contacts.flatMap(c=>c.warnings))],[contacts])
  const conflictCount=contacts.filter(c=>(archiveMatches.get(c.card.id)?.length??0)>0||(fileMatches.get(c.card.id)?.length??0)>0).length
  const visible=filtered.slice(page*50,page*50+50)
  function append(parsed:{contacts:Contact[];total:number;invalid:number},name:string){
    if(contacts.length+parsed.contacts.length>bridgeLimits.records||currentBytes.current+fileBytes.current>bridgeLimits.bytes){setError(t('Çalışma alanı sınırı aşıldı. Önce dışa aktarın ve temizleyin.','Workspace limit exceeded. Export and clear first.'));return false}
    setContacts(old=>[...old,...parsed.contacts]);setSelected(old=>new Set([...old,...parsed.contacts.map(c=>c.card.id)]));setTotal(v=>v+parsed.total);setInvalid(v=>v+parsed.invalid);setFiles(old=>[...old,name]);currentBytes.current+=fileBytes.current;setPage(0);return true
  }
  const [filename,setFilename]=useState('')
  function selectSheet(value:Extract<BridgeInput,{sheets:unknown}>,index:number,hasHeader:boolean){
    const rows=value.sheets[index]?.rows??[]
    const width=rows.reduce((max,row)=>Math.max(max,row.length),0)
    setSheet(index);setHeader(hasHeader);setMapping(hasHeader?proposeMapping(Array.from({length:width},(_,i)=>rows[0]?.[i]??'')):Array.from({length:width},()=> 'ignore'))
  }
  function cancelRead(){worker.current?.terminate();worker.current=null;setBusy(false);setMessage(t('Dosya okuma iptal edildi.','File reading cancelled.'))}
  function open(file:File|undefined){
    if(!file||busy)return
    setError('');setMessage('');setPending(undefined)
    try{checkBridgeFile(file);if(currentBytes.current+file.size>bridgeLimits.bytes)throw new Error('file-size')}catch{setError(t('VCF, CSV veya XLSX seçin. Toplam çalışma alanı dosya sınırı 50 MB. XLS desteklenmez.','Choose VCF, CSV or XLSX. Workspace file limit is 50 MB total. XLS is unsupported.'));return}
    setFilename(file.name);fileBytes.current=file.size;setBusy(true)
    let w:Worker
    try{w=new Worker(new URL('../services/bridge-worker.ts',import.meta.url),{type:'module'})}catch{setBusy(false);setError(t('Dosya okuyucu başlatılamadı.','File reader could not start.'));return}
    worker.current=w
    const failed=()=>{w.terminate();worker.current=null;setBusy(false);setError(t('Dosya okunamadı veya sınırları aşıyor. UTF-8 ve desteklenen biçimi kontrol edin.','File could not be read or exceeds limits. Check UTF-8 and supported format.'))}
    w.onerror=failed
    w.onmessage=(event:MessageEvent<{ok:true;input:BridgeInput}|{ok:false}>)=>{
      if(!event.data.ok){failed();return}
      w.terminate();worker.current=null;setBusy(false)
      const input=event.data.input
      if(input.format==='vcf') append(input.parsed,file.name)
      else{setPending(input);selectSheet(input,0,true)}
    }
    w.postMessage(file)
  }
  function clear(){setContacts([]);setSelected(new Set());setPending(undefined);setFiles([]);setTotal(0);setInvalid(0);setDecisions({});setPage(0);setQuery('');setError('');currentBytes.current=0;setMessage(t('Çalışma alanı temizlendi.','Workspace cleared.'))}
  async function exportList(format:Format,share:boolean,all=false){
    setBusy(true);setError('');setMessage('')
    try{const result=await deliver(await bridgeFile(all?contacts:chosen,format),share);setMessage(result==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):result==='shared'?t('Sistem paylaşımı tamamlandı; rehbere kaydedildiği doğrulanamaz.','System sharing completed; contact import is not verified.'):t('Dosya indirme başlatıldı.','File download started.'))}
    catch{setError(t('Dosya oluşturulamadı veya paylaşılamadı.','File could not be created or shared.'))}
    finally{setBusy(false)}
  }
  async function commit(){
    setBusy(true);setError('')
    try{const result=await importBridge(chosen,decisions);setMessage(t(`${result.added} eklendi, ${result.updated} güncellendi, ${result.skipped} atlandı.`,`${result.added} added, ${result.updated} updated, ${result.skipped} skipped.`));setConfirm(false);setDecisions({})}
    catch{setError(t('Aktarım tamamlanamadı. Arşiv değişmiş veya alan sınırı aşılmış olabilir; hiçbir kısmi değişiklik yazılmadı.','Import failed. Archive may have changed or limits were exceeded; no partial changes were written.'));setConfirm(false)}
    finally{setBusy(false)}
  }
  function merge(){if(!mergePending)return;try{
    const {old,next}=mergePending;const merged=mergeContact(old,next)
    setContacts(items=>items.filter(c=>c.card.id!==next.card.id).map(c=>c.card.id===old.card.id?merged:c))
    setSelected(ids=>new Set([...ids].filter(id=>id!==next.card.id)));setDecisions({});setMergePending(undefined);setPage(0)
  }catch{setError(t('Birleştirme alan sınırlarını aşıyor.','Merge exceeds field limits.'));setMergePending(undefined)}}
  useEffect(()=>{const api=picker();let active=true;if(api)void pickerFields(api).then(f=>{if(active)setFields(f)}).catch(()=>{});return()=>{active=false}},[])
  const incomingHandled=useRef(false)
  useEffect(()=>{if(incomingFile&&!incomingHandled.current){incomingHandled.current=true;open(incomingFile);onIncomingConsumed?.()}},[incomingFile])
  async function selectPhone(){const api=picker();if(!api||!fields.length||busy)return;setBusy(true);setError('');try{const rows=await api.select(fields,{multiple:true});if(!rows.length)return;const parsed=pickedContacts(rows);fileBytes.current=new Blob([JSON.stringify(parsed.contacts)]).size;append(parsed,t('Telefon rehberi','Phone contacts'))}catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setError(t('Telefon rehberi açılamadı. VCF dosyası kullanabilirsiniz.','Phone contacts unavailable. Use a VCF file instead.'))}finally{setBusy(false)}}
  const rows=pending?.sheets[sheet]?.rows??[]
  const reason=(a:Contact,b:Contact)=>({
    'same-fields':t('Ad, telefon ve e-posta eşleşiyor','Name, phone and email match'),uid:t('Dosya kimliği eşleşiyor','File UID matches'),email:t('E-posta eşleşiyor','Email matches'),'shared-phone':t('Farklı adlar, ortak telefon','Different names, shared phone'),phone:t('Telefon eşleşiyor','Phone matches'),name:t('Yalnızca ad eşleşiyor','Name only matches')
  })[matchReason(a,b)]
  return <section className="screen-flow">
    <div className="page-heading"><h1>{t('Rehber Köprüsü','Contact Bridge')}</h1></div>
    <div className="panel screen-flow">
      <p>{t('Dosyalar yalnızca bu oturumda, cihazınızda işlenir. Sayfadan ayrılınca veya yenileyince geçici alan silinir. Telefon rehberinin tamamına erişilmez; varsa sistem seçicisinden yalnız seçilen kişiler alınır.','Files are processed on your device for this session only. Leaving or refreshing clears the workspace. No full phone contact access; only contacts explicitly chosen in the system picker are received.')}</p>
      <label>{t('Çalışma modu','Workspace mode')}<select value={mode} onChange={e=>setMode(e.target.value as typeof mode)}><option value="move">{t('Rehber taşıma','Move contacts')}</option><option value="archive">{t('Arşive kişi aktarma','Import into archive')}</option></select></label>
      <div className="actions">{fields.length>0&&<button disabled={busy||!!pending} onClick={()=>void selectPhone()}>{t('Telefon Rehberinden Seç','Select from Phone Contacts')}</button>}<label className="button file-button">{t('Rehber dosyası aç (VCF, CSV, XLSX)','Open contacts file (VCF, CSV, XLSX)')}<input aria-label={t('Rehber dosyası','Contacts file')} disabled={busy||!!pending} type="file" accept=".vcf,.csv,.xlsx" onChange={e=>{open(e.currentTarget.files?.[0]);e.currentTarget.value=''}}/></label><button disabled={busy} onClick={clear}>{t('Çalışma alanını temizle','Clear workspace')}</button>{busy&&worker.current&&<button onClick={cancelRead}>{t('Okumayı iptal et','Cancel reading')}</button>}</div>
      {busy&&<p role="status">{t('İşlem sürüyor…','Processing…')}</p>}
      <p>{fields.length?t('Yalnız seçilen kişiler ve desteklenen alanlar alınır. Fotoğraf veya tüm rehber yedeği alınmaz.','Only selected contacts and supported fields are received. No photo or complete phone backup.')+' '+fields.map(f=>({name:t('Ad','Name'),tel:t('Telefon','Phone'),email:t('E-posta','Email'),address:t('Adres','Address'),icon:t('Fotoğraf','Photo')})[f]).join(', '):t('Doğrudan rehber seçimi bu ortamda kullanılmıyor. VCF dosyasını açabilirsiniz.','Direct contact selection is unavailable here. Open a VCF file instead.')}</p><BackupVault t={t} incomingFile={incomingVault} onIncomingConsumed={onIncomingConsumed} contacts={async()=>{if(!chosen.length)throw new Error('empty');return (await bridgeFile(chosen,'vcf')).text()}} onContacts={value=>{fileBytes.current=new Blob([value.vcf]).size;return append(value.parsed,'CVault')}}/>
      <details><summary>{t('Telefonlar arasında taşıma / sıfırlama','Move between phones / reset')}</summary>
        <label>{t('Senaryo','Scenario')}<select value={scenario} onChange={e=>setScenario(e.target.value)}><option value="general">{t('Genel VCF yönetimi','General VCF management')}</option>{['iPhone → Android','Android → iPhone','iPhone → iPhone','Android → Android'].map(s=><option key={s}>{s}</option>)}<option value="reset">{t('Telefonumu sıfırlayacağım','Reset my phone')}</option></select></label>
        <p>{scenario.startsWith('iPhone')?t('iPhone Kişiler → Listeler: listeye basılı tutup Dışa Aktar seçeneğini kullanın; alternatif olarak iCloud.com Kişiler (tablet/bilgisayar).','iPhone Contacts → Lists: touch and hold a list and choose Export; alternatively iCloud.com Contacts (tablet/computer).'):scenario.startsWith('Android')?t('Google Kişiler → Düzenle/Yönet → Dosyaya aktar → VCF; menüler üreticiye göre değişebilir.','Google Contacts → Fix & manage → Export to file → VCF; menus vary by manufacturer.'):t('Kaynak cihazın Kişiler uygulamasında VCF dışa aktarma seçeneğini kullanın.','Use VCF export in the source device Contacts app.')}</p>
        <p>{t('Dosyayı burada açın, kişi sayısını kontrol edin, seçin ve VCF indirin veya paylaşın. Yeni Android cihazda Kişiler uygulamasının dosyadan içe aktarma seçeneğini; iPhone’da mesaj/e-postadaki VCF ekini açın.','Open here, verify count, select contacts and download or share VCF. On Android use Contacts import from file; on iPhone open a VCF attachment in a message or email.')}</p>
        <p>{t('Sıfırlamadan önce dosyanın başka bir cihazda erişilebilir kopyasını doğrulayın. WhatsApp geçmişi de silinebilir. VCF, Duayen Tools tam JSON yedeği değildir.','Before reset, verify an accessible copy on another device. WhatsApp history may be erased too. VCF is not a full Duayen Tools JSON backup.')}</p>
        <div className="actions"><a href="https://support.apple.com/guide/iphone/iph075ddebf2/ios" target="_blank" rel="noreferrer">Apple</a><a href="https://support.google.com/contacts/answer/7199294" target="_blank" rel="noreferrer">Google Contacts</a></div>
      </details>
    </div>
    {pending&&<div className="panel screen-flow">
      <h2>{t('Sütun eşleştirme','Column mapping')} · {filename}</h2>
      <label>{t('Çalışma sayfası','Worksheet')}<select value={sheet} onChange={e=>selectSheet(pending,+e.target.value,header)}>{pending.sheets.map((s,i)=><option key={i} value={i}>{s.name}</option>)}</select></label>
      <label className="check"><input type="checkbox" checked={header} onChange={e=>selectSheet(pending,sheet,e.target.checked)}/>{t('İlk satır başlık','First row is header')}</label>
      {pending.format==='xlsx'&&<p className="notice">{t('Excel sayısal hücrelerde baştaki sıfırları kaybetmiş olabilir. Saklanan değer kullanılır; formüller çalıştırılmaz, mevcut önbellek değerleri okunabilir.','Excel numeric cells may have lost leading zeros. Stored values are used; formulas are not executed, cached values may be read.')}</p>}
      <p>{rows.length} {t('satır','rows')}</p>
      <div className="form-grid">{mapping.map((field,i)=><label key={i}>{header?(rows[0]?.[i]||t('Adsız sütun','Unnamed column')):t('Sütun','Column')+' '+(i+1)} · {(rows[header?1:0]?.[i]??'').slice(0,60)}<select aria-label={t('Sütun','Column')+' '+(i+1)} value={field} onChange={e=>setMapping(old=>old.map((v,j)=>i===j?e.target.value as Mapping:v))}>{mappingFields.map(f=><option key={f} value={f}>{t(...labels[f])}</option>)}</select></label>)}</div>
      <div className="actions"><button onClick={()=>setPending(undefined)}>{t('İptal','Cancel')}</button><button className="primary" onClick={()=>{try{if(append(mapRows(rows,mapping,header,pending.format),filename))setPending(undefined)}catch{setError(t('Sütunlar işlenemedi.','Could not process columns.'))}}}>{t('Kişileri önizle','Preview contacts')}</button></div>
    </div>}
    {files.length>0&&<div className="panel screen-flow">
      <h2>{t('Kişi önizlemesi','Contact preview')}</h2><button aria-expanded={healthOpen} onClick={()=>setHealthOpen(!healthOpen)}>{t('Rehber Sağlığı','Contact Health')}</button>{healthReport&&<div className="panel screen-flow"><strong>{healthReport.score??'—'} / 100</strong><p>{t('Yerel biçim göstergesi; doğruluk garantisi değildir.','Local format indicator, not a guarantee of accuracy.')}</p><p>{t('Benzer / iletişim eksik / biçim / tutarlılık','Similar / no channel / format / consistency')}: {healthReport.candidates.length} / {healthReport.issues.channel.length} / {healthReport.issues.format.length} / {healthReport.issues.consistency.length}</p>{healthReport.candidates.slice(0,20).map(c=><div key={c.key} className="actions"><span>{labelOf(c.a)} / {labelOf(c.b)} · {c.level}</span><button onClick={()=>{const old=contacts.find(x=>x.card.id===c.a.id),next=contacts.find(x=>x.card.id===c.b.id);if(old&&next)setMergePending({old,next})}}>{t('Birleştirmeyi incele','Review merge')}</button></div>)}</div>}
      <p className="bridge-wrap">{files.join(' · ')}</p>
      <p role="status">{t('Toplam / geçerli / eksik / geçersiz / benzer / seçili','Total / valid / incomplete / invalid / similar / selected')}: {total} / {contacts.length} / {contacts.filter(c=>c.card.needsReview).length} / {invalid} / {conflictCount} / {chosen.length}</p>
      {!!warnings.length&&<p className="notice bridge-wrap">{t('Arşiv, CSV, Excel ve JSON biçiminde dönüştürülen veya desteklenmeyen alanlar (değiştirilmemiş VCF blokları özgün alanlarını korur):','Converted or unsupported fields in archive, CSV, Excel and JSON (unchanged VCF blocks retain original fields):')} {warnings.join(', ')}</p>}
      <label>{t('Kişi ara','Search contacts')}<input type="search" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/></label>
      <div className="actions"><button onClick={()=>setSelected(new Set(contacts.map(c=>c.card.id)))}>{t('Tümünü seç','Select all')}</button><button onClick={()=>setSelected(new Set())}>{t('Seçimleri kaldır','Clear selection')}</button></div>
      {visible.map(c=>{
        const existing=archiveMatches.get(c.card.id)??[],inside=fileMatches.get(c.card.id)??[]
        const decision=decisions[c.card.id]
        return <article className="bridge-person" key={c.card.id}>
          <label className="check bridge-wrap"><input type="checkbox" checked={selected.has(c.card.id)} onChange={e=>setSelected(old=>{const next=new Set(old);if(e.target.checked)next.add(c.card.id);else next.delete(c.card.id);return next})}/><strong>{labelOf(c.card)||t('İsimsiz','Unnamed')}</strong></label>
          <p className="bridge-wrap">{[c.card.company,c.card.jobTitle,...c.card.phoneNumbers.map(p=>p.number),...c.card.emailAddresses].filter(Boolean).join(' · ')}</p>
          {healthOpen&&correctionsOf(c.card).length>0&&<details><summary>{t('Biçim düzeltmesi','Format correction')}</summary><p className="bridge-wrap">{JSON.stringify({phone:c.card.phoneNumbers,email:c.card.emailAddresses,name:labelOf(c.card)})} → {JSON.stringify({phone:standardize(c.card).phoneNumbers,email:standardize(c.card).emailAddresses,name:labelOf(standardize(c.card))})}</p>{c.raw&&<p>{t('Özgün VCF için yalnızca güvenli telefon/e-posta değerleri düzenlenir; diğer alanlar ve etiketler korunur.','For original VCF, only safe telephone/email values are edited; other fields and labels are preserved.')}</p>}<button onClick={()=>setContacts(old=>old.map(x=>x.card.id===c.card.id?normalizeOriginalVcf(x,standardize):x))}>{t('Düzeltmeyi uygula','Apply correction')}</button></details>}<details><summary>{t('Alanları incele','Review fields')}</summary><p className="bridge-wrap">{[c.card.notes,...c.card.websites,...c.card.tags,...c.card.addresses.map(a=>Object.values(a).join(', '))].filter(Boolean).join(' · ')}</p>{!!c.warnings.length&&<p className="bridge-wrap">{t('Özgün ek alanlar','Original additional fields')}: {c.warnings.join(', ')}</p>}</details>
          {!!inside.length&&<div><p>{t('Dosya içi olası benzer','Possible match in workspace')}: {labelOf(inside[0].card)} · {reason(c,inside[0])}</p><button disabled={busy} onClick={()=>setMergePending({old:inside[0],next:c})}>{t('Bu iki kişiyi birleştir','Merge these two contacts')}</button></div>}
          {mode==='archive'&&!!existing.length&&<div className="form-grid"><label>{t('Arşivde olası benzer','Possible archive match')}<select value={decision?.target?.id??existing[0].card.id} onChange={e=>setDecisions(old=>({...old,[c.card.id]:{choice:decision?.choice??'keep',target:existing.find(x=>x.card.id===e.target.value)?.card}}))}>{existing.map(x=><option key={x.card.id} value={x.card.id}>{labelOf(x.card)} · {reason(c,x)} · {x.card.phoneNumbers[0]?.number||x.card.emailAddresses[0]}</option>)}</select></label><label>{t('Karar','Decision')}<select value={decision?.choice??'keep'} onChange={e=>setDecisions(old=>({...old,[c.card.id]:{choice:e.target.value as Decision['choice'],target:decision?.target??existing[0].card}}))}><option value="keep">{t('Mevcut kaydı koru','Keep existing')}</option><option value="separate">{t('Ayrı ekle','Add separately')}</option><option value="merge">{t('Birleştir','Merge')}</option><option value="replace">{t('Güncelle','Replace')}</option><option value="skip">{t('Atla','Skip')}</option></select></label></div>}
        </article>
      })}
      <div className="actions"><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>{t('Önceki','Previous')}</button><span>{page+1} / {Math.max(1,Math.ceil(filtered.length/50))}</span><button disabled={(page+1)*50>=filtered.length} onClick={()=>setPage(p=>p+1)}>{t('Sonraki','Next')}</button></div>
      <div className="actions">{(['vcf','csv','xlsx','json'] as Format[]).map(format=><button key={format} disabled={busy||!chosen.length} onClick={()=>void exportList(format,false)}>{format.toUpperCase()} {t('indir','download')}</button>)}<label>{t('Paylaşım biçimi','Sharing format')}<select value={shareFormat} onChange={e=>setShareFormat(e.target.value as Format)}>{(['vcf','csv','xlsx','json'] as Format[]).map(f=><option key={f} value={f}>{f.toUpperCase()}</option>)}</select></label><button disabled={busy||!chosen.length} onClick={()=>void exportList(shareFormat,true)}>{t('Dosyayı paylaş','Share file')}</button><button disabled={busy||!contacts.length} onClick={()=>void exportList('vcf',false,true)}>{t('Tümünü VCF indir','Download all VCF')}</button></div>
      {mode==='archive'&&<button className="primary" disabled={busy||!chosen.length} onClick={()=>setConfirm(true)}>{t('Seçilenleri arşive aktar','Import selected into archive')} ({chosen.length})</button>}
    </div>}
    {message&&<p role="status">{message}</p>}{error&&<p role="alert" className="notice">{error}</p>}
    {confirm&&<Dialog title={t('Arşive aktarımı onayla','Confirm archive import')} close={()=>{if(!busy)setConfirm(false)}}><p>{chosen.length} {t('seçili kişi. Benzer kayıtlarda varsayılan karar mevcut kaydı korumaktır. Çalışma alanındaki benzer kişiler birleştirilmediyse ayrı eklenir. Özgün VCF ek alanları arşive aktarılmaz.','selected contacts. Possible matches default to keeping existing records. Workspace matches are added separately unless merged. Extra VCF fields are not imported into the archive.')}</p><div className="actions"><button disabled={busy} onClick={()=>setConfirm(false)}>{t('İptal','Cancel')}</button><button className="primary" disabled={busy} onClick={()=>void commit()}>{t('Aktarımı onayla','Confirm import')}</button></div></Dialog>}
    {mergePending&&<Dialog title={t('Kişileri birleştir','Merge contacts')} close={()=>setMergePending(undefined)}><p>{t('Bu işlem iki geçici kaydı birleştirip standart VCF 3.0 alanlarına dönüştürür. Özgün ek alanlar, etiketler veya fotoğraf kaybolabilir. Önce özgün dosyaları saklayın.','This merges two temporary records into standard VCF 3.0 fields. Extra original fields, labels or photos may be lost. Keep original files first.')}</p><div className="actions"><button onClick={()=>setMergePending(undefined)}>{t('İptal','Cancel')}</button><button onClick={merge}>{t('Birleştirmeyi onayla','Confirm merge')}</button></div></Dialog>}
  </section>
}
