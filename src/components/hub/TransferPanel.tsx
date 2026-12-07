import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft} from 'lucide-react'
import type {Translate} from '../../i18n'
import {labelOf,type Card} from '../../services/cards'
import {checkBridgeFile,type BridgeInput} from '../../services/bridge-reader'
import {bridgeFile,bridgeLimits,mapRows,proposeMapping,type Contact,type Mapping} from '../../services/contact-bridge'
import {importBridge} from '../../services/bridge-archive'
import {picker,pickerFields,type ContactField} from '../../services/platform-capabilities'
import {pickedContacts} from '../../services/contact-picker'
import {deliver,makeFile,type Format} from '../../services/export'

type Platform='iphone'|'android'
type Props={
  t:Translate
  archive:Card[]
  onBack:()=>void
}

export function TransferPanel({t,archive,onBack}:Props){
  const [platform,setPlatform]=useState<Platform>('iphone')
  const [contacts,setContacts]=useState<Contact[]>([])
  const [selected,setSelected]=useState<Set<string>>(new Set())
  const [busy,setBusy]=useState(false)
  const [status,setStatus]=useState('')
  const [error,setError]=useState('')
  const [fields,setFields]=useState<ContactField[]>([])
  const [pending,setPending]=useState<Extract<BridgeInput,{sheets:unknown}>>()
  const [mapping,setMapping]=useState<Mapping[]>([])
  const [sheet,setSheet]=useState(0)
  const [header,setHeader]=useState(true)
  const worker=useRef<Worker|null>(null)
  const fileBytes=useRef(0)
  const currentBytes=useRef(0)

  useEffect(()=>()=>worker.current?.terminate(),[])
  useEffect(()=>{
    const api=picker()
    let active=true
    if(api)void pickerFields(api).then(f=>{if(active)setFields(f)}).catch(()=>{})
    return()=>{active=false}
  },[])

  const chosen=contacts.filter(c=>selected.has(c.card.id))
  const archiveChosen=useMemo(()=>archive.slice(0,500),[archive])

  function append(parsed:{contacts:Contact[];total:number;invalid:number},name:string){
    if(contacts.length+parsed.contacts.length>bridgeLimits.records||currentBytes.current+fileBytes.current>bridgeLimits.bytes){
      setError(t('Çalışma alanı sınırı aşıldı.','Workspace limit exceeded.'))
      return false
    }
    setContacts(old=>[...old,...parsed.contacts])
    setSelected(old=>new Set([...old,...parsed.contacts.map(c=>c.card.id)]))
    currentBytes.current+=fileBytes.current
    setStatus(t(`${parsed.contacts.length} kişi yüklendi (${name}).`,`${parsed.contacts.length} contacts loaded (${name}).`))
    return true
  }

  function open(file:File|undefined){
    if(!file||busy)return
    setError('');setStatus('');setPending(undefined)
    try{
      checkBridgeFile(file)
      if(currentBytes.current+file.size>bridgeLimits.bytes)throw new Error('file-size')
    }catch{
      setError(t('VCF, CSV veya XLSX seçin (toplam 50 MB).','Choose VCF, CSV or XLSX (50 MB total).'))
      return
    }
    fileBytes.current=file.size
    setBusy(true)
    let w:Worker
    try{w=new Worker(new URL('../../services/bridge-worker.ts',import.meta.url),{type:'module'})}
    catch{setBusy(false);setError(t('Dosya okuyucu başlatılamadı.','File reader could not start.'));return}
    worker.current=w
    const failed=()=>{w.terminate();worker.current=null;setBusy(false);setError(t('Dosya okunamadı.','Could not read file.'))}
    w.onerror=failed
    w.onmessage=(event:MessageEvent<{ok:true;input:BridgeInput}|{ok:false}>)=>{
      if(!event.data.ok){failed();return}
      w.terminate();worker.current=null;setBusy(false)
      const input=event.data.input
      if(input.format==='vcf')append(input.parsed,file.name)
      else{
        setPending(input)
        const rows=input.sheets[0]?.rows??[]
        const width=rows.reduce((max,row)=>Math.max(max,row.length),0)
        setSheet(0);setHeader(true);setMapping(proposeMapping(Array.from({length:width},(_,i)=>rows[0]?.[i]??'')))
      }
    }
    w.postMessage(file)
  }

  async function selectPhone(){
    const api=picker()
    if(!api||!fields.length||busy)return
    setBusy(true);setError('')
    try{
      const rows=await api.select(fields,{multiple:true})
      if(!rows.length)return
      const parsed=pickedContacts(rows)
      fileBytes.current=new Blob([JSON.stringify(parsed.contacts)]).size
      append(parsed,t('Telefon rehberi','Phone contacts'))
    }catch(e){
      if(!(e instanceof DOMException&&e.name==='AbortError'))
        setError(t('Rehber seçici yok; VCF dosyası kullanın.','No contact picker; use a VCF file.'))
    }finally{setBusy(false)}
  }

  async function exportWorkspace(format:Format='vcf',share=false){
    if(!chosen.length||busy)return
    setBusy(true);setError('')
    try{
      const result=await deliver(await bridgeFile(chosen,format),share)
      setStatus(result==='cancelled'
        ?t('Paylaşım iptal edildi.','Sharing cancelled.')
        :result==='shared'
          ?t('Paylaşıldı — hedef cihazda rehbere kaydı siz doğrulayın.','Shared — confirm save in the target contacts app.')
          :t('VCF indirildi.','VCF downloaded.'))
    }catch{setError(t('Dışa aktarma başarısız.','Export failed.'))}
    finally{setBusy(false)}
  }

  async function exportArchive(){
    if(!archive.length||busy)return
    setBusy(true);setError('')
    try{
      await deliver(await makeFile(archiveChosen,'vcf'),false)
      setStatus(t('Arşiv VCF indirildi.','Archive VCF downloaded.'))
    }catch{setError(t('Dışa aktarma başarısız.','Export failed.'))}
    finally{setBusy(false)}
  }

  async function saveToArchive(){
    if(!chosen.length||busy)return
    setBusy(true);setError('')
    try{
      const result=await importBridge(chosen,{})
      setStatus(t(`${result.added} eklendi, ${result.updated} güncellendi, ${result.skipped} atlandı.`,`${result.added} added, ${result.updated} updated, ${result.skipped} skipped.`))
    }catch{setError(t('Arşive yazılamadı.','Could not write to archive.'))}
    finally{setBusy(false)}
  }

  function clearWorkspace(){
    setContacts([]);setSelected(new Set());setPending(undefined);currentBytes.current=0
    setStatus(t('Geçici alan temizlendi.','Workspace cleared.'));setError('')
  }

  const tip=platform==='iphone'
    ?[
      t('iPhone → Dışarı: Kişiler → Listeler → listeye basılı tut → Dışa Aktar (veya iCloud.com).','iPhone → Out: Contacts → Lists → touch & hold list → Export (or iCloud.com).'),
      t('Claudevizit’te VCF açın, seçin, gerekirse arşive alın.','Open the VCF here, select, optionally save to archive.'),
      t('iPhone → İçeri: indirdiğiniz .vcf dosyasını Dosyalar / Mail’de açın → Ekle.','iPhone → In: open the .vcf in Files / Mail → Add.'),
    ]
    :[
      t('Android → Dışarı: Google Kişiler → Düzenle/Yönet → Dosyaya aktar → VCF.','Android → Out: Google Contacts → Fix & manage → Export → VCF.'),
      t('Claudevizit’te VCF açın, seçin, gerekirse arşive alın.','Open the VCF here, select, optionally save to archive.'),
      t('Android → İçeri: Kişiler → İçe aktar / dosyadan içe aktar → .vcf seçin.','Android → In: Contacts → Import from file → choose .vcf.'),
    ]

  return (
    <section className="id-tool-panel id-transfer" aria-label={t('İçe / Dışa aktar','Import / Export')}>
      <header className="id-tool-head">
        <button type="button" className="id-icon-btn" onClick={onBack} aria-label={t('Geri','Back')}><ArrowLeft size={18}/></button>
        <h2>{t('İçe / Dışa aktar','Import / Export')}</h2>
      </header>

      <p className="id-lead">{t('Rehber doğrudan yazılmaz. VCF indirip iPhone veya Android rehberinizde açarsınız — tamamen cihazda.','Contacts are not written directly. Download a VCF and open it in iPhone or Android contacts — all on-device.')}</p>

      <div className="id-mode-toggle" role="group" aria-label={t('Cihaz','Device')}>
        <button type="button" className={platform==='iphone'?'is-active':undefined} onClick={()=>setPlatform('iphone')}>iPhone</button>
        <button type="button" className={platform==='android'?'is-active':undefined} onClick={()=>setPlatform('android')}>Android</button>
      </div>
      <ol className="id-tips">{tip.map(line=><li key={line}>{line}</li>)}</ol>

      <div className="id-transfer-grid">
        <article className="id-transfer-card">
          <h3>{t('İçe aktar','Import')}</h3>
          <p>{t('Telefon rehberini veya VCF’i buraya alın.','Bring phone contacts or a VCF here.')}</p>
          <div className="id-collected-actions">
            {fields.length>0&&<button type="button" className="id-soft-btn" disabled={busy||!!pending} onClick={()=>void selectPhone()}>{t('Rehberden seç','Pick from contacts')}</button>}
            <label className="id-file-btn">
              {t('VCF / CSV / XLSX aç','Open VCF / CSV / XLSX')}
              <input type="file" accept=".vcf,.csv,.xlsx,text/vcard,text/csv" disabled={busy||!!pending} onChange={e=>{open(e.currentTarget.files?.[0]);e.currentTarget.value=''}}/>
            </label>
          </div>
        </article>
        <article className="id-transfer-card">
          <h3>{t('Dışa aktar','Export')}</h3>
          <p>{t('Seçilenleri veya arşivi rehbere taşıyın.','Move selection or archive into contacts.')}</p>
          <div className="id-collected-actions">
            <button type="button" className="id-primary" disabled={busy||!chosen.length} onClick={()=>void exportWorkspace('vcf',false)}>{t(`Seçilen VCF (${chosen.length})`,`Selected VCF (${chosen.length})`)}</button>
            <button type="button" className="id-soft-btn" disabled={busy||!chosen.length} onClick={()=>void exportWorkspace('vcf',true)}>{t('Paylaş','Share')}</button>
            <button type="button" className="id-soft-btn" disabled={busy||!archive.length} onClick={()=>void exportArchive()}>{t(`Arşiv VCF (${Math.min(archive.length,500)})`,`Archive VCF (${Math.min(archive.length,500)})`)}</button>
          </div>
        </article>
      </div>

      {pending&&(
        <div className="id-transfer-card">
          <h3>{t('Sütun eşleştirme','Column mapping')}</h3>
          <label>{t('Sayfa','Sheet')}
            <select value={sheet} onChange={e=>{
              const index=+e.target.value
              const rows=pending.sheets[index]?.rows??[]
              const width=rows.reduce((max,row)=>Math.max(max,row.length),0)
              setSheet(index);setMapping(header?proposeMapping(Array.from({length:width},(_,i)=>rows[0]?.[i]??'')):Array.from({length:width},()=>'ignore' as Mapping))
            }}>
              {pending.sheets.map((s,i)=><option key={i} value={i}>{s.name}</option>)}
            </select>
          </label>
          <label className="id-check"><input type="checkbox" checked={header} onChange={e=>{
            const has=e.target.checked
            const rows=pending.sheets[sheet]?.rows??[]
            const width=rows.reduce((max,row)=>Math.max(max,row.length),0)
            setHeader(has);setMapping(has?proposeMapping(Array.from({length:width},(_,i)=>rows[0]?.[i]??'')):Array.from({length:width},()=>'ignore' as Mapping))
          }}/>{t('İlk satır başlık','First row is header')}</label>
          <div className="id-collected-actions">
            <button type="button" className="id-soft-btn" onClick={()=>setPending(undefined)}>{t('İptal','Cancel')}</button>
            <button type="button" className="id-primary" onClick={()=>{
              try{
                const rows=pending.sheets[sheet]?.rows??[]
                if(append(mapRows(rows,mapping,header,pending.format),'sheet'))setPending(undefined)
              }catch{setError(t('Sütunlar işlenemedi.','Could not process columns.'))}
            }}>{t('Önizle','Preview')}</button>
          </div>
        </div>
      )}

      {!!contacts.length&&(
        <div className="id-transfer-card">
          <header className="id-section-head">
            <div>
              <h3>{t('Geçici önizleme','Temporary preview')}</h3>
              <p>{t(`${contacts.length} kişi · seçili ${chosen.length}`,`${contacts.length} contacts · ${chosen.length} selected`)}</p>
            </div>
            <button type="button" className="id-text-btn" onClick={clearWorkspace}>{t('Temizle','Clear')}</button>
          </header>
          <div className="id-collected-actions">
            <button type="button" className="id-soft-btn" onClick={()=>setSelected(new Set(contacts.map(c=>c.card.id)))}>{t('Tümünü seç','Select all')}</button>
            <button type="button" className="id-soft-btn" onClick={()=>setSelected(new Set())}>{t('Seçimi kaldır','Clear selection')}</button>
            <button type="button" className="id-primary" disabled={busy||!chosen.length} onClick={()=>void saveToArchive()}>{t('Seçilenleri arşive al','Save selected to archive')}</button>
          </div>
          <ul className="id-card-list">
            {contacts.slice(0,60).map(c=>(
              <li key={c.card.id}>
                <label className="id-card-row">
                  <input type="checkbox" checked={selected.has(c.card.id)} onChange={e=>{
                    setSelected(old=>{
                      const next=new Set(old)
                      if(e.target.checked)next.add(c.card.id)
                      else next.delete(c.card.id)
                      return next
                    })
                  }}/>
                  <span className="id-card-row-body">
                    <strong>{labelOf(c.card)||t('İsimsiz','Unnamed')}</strong>
                    <span>{[c.card.company,...c.card.phoneNumbers.map(p=>p.number),...c.card.emailAddresses].filter(Boolean).join(' · ')}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {contacts.length>60&&<p className="id-status">{t('İlk 60 kişi gösterilir.','Showing first 60 contacts.')}</p>}
        </div>
      )}

      {busy&&<p className="id-status" role="status">{t('İşlem sürüyor…','Working…')}</p>}
      {status&&<p className="id-status" role="status">{status}</p>}
      {error&&<p className="id-status" role="alert">{error}</p>}
    </section>
  )
}
