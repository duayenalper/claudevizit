import {useEffect,useMemo,useState} from 'react'
import {Download, Upload, ExternalLink, Copy, Share2} from 'lucide-react'
import {cards,labelOf,cardSchema, type Card} from '../services/cards'
import {deliver} from '../services/export'
import {claudeExport,compareContact,inspectTransfer,importClaudeTransfer,planTransfer,transferLimit,transferState,type TransferChoice,type TransferDecision,type TransferInput,type TransferReport} from '../services/claude-transfer'
import {extractionDrafts,extractionPrompt} from '../services/claude-extraction'
import {artifactUrl,claudeCapabilities} from '../services/claude-capabilities'
export {artifactUrl} from '../services/claude-capabilities'
import type {Translate} from '../i18n'

const linkKey='kartvizit-claude-artifact'
const obsoleteExample='https://claude.ai/artifact/5aZ3uLS5ZtFxYkCj8Cqnzi'
function loadLink(){
  try{
    const override=localStorage.getItem(linkKey)
    return override && override!==obsoleteExample ? override : ''
  }catch{return ''}
}
function setLocalArtifact(value: string) {
  try {
    const link = artifactUrl(value)
    if (link) localStorage.setItem(linkKey, link)
    else localStorage.removeItem(linkKey)
  } catch { /* Storage can be unavailable. */ }
}

export function ClaudeScan({t, online,notify,local}:{t:Translate;online:boolean;notify:(message:string)=>void;local:()=>void}) {
  const [link, setLink] = useState(loadLink)
  const url = artifactUrl(link)
  const capability=claudeCapabilities(link,online)
  const [copied,setCopied]=useState(false)
  return <section className="panel screen-flow claude-transfer" aria-label={t('Claude taraması','Claude scan')}>
    <h2>{t('Claude ile kartvizit tara','Scan a business card with Claude')}</h2>
    <p>{t('Görseli yalnızca siz seçip Claude’a yüklediğinizde harici hizmette işlenir. İnternet, hesap erişimi ve kullanım kotası gerekebilir. Duayen Tools kendiliğinden veri göndermez.','Images are processed externally only when you choose to upload them to Claude. Internet, account access and usage limits may apply. Duayen Tools sends nothing automatically.')}</p>
    <label>{t('Özel Claude Yapıtı bağlantısı','Private Claude Artifact link')}
      <input type="url" value={link} onChange={event=>{
        const value = event.target.value
        setLink(value)
        setLocalArtifact(value)
      }}/>
    </label>
    {link && !url && <p role="alert">{t('Geçerli bir Claude Yapıtı bağlantısı girin.','Enter a valid Claude Artifact link.')}</p>}
    {!online ? <p role="status">{t('Claude taraması için internete bağlanın.','Connect to the internet to scan with Claude.')}</p> :
      <a className="button primary" href={url || 'https://claude.ai/login'} target="_blank" rel="noopener noreferrer">
        <ExternalLink/>{url ? t('Claude ile giriş yap ve tara','Sign in with Claude and scan') : t('Claude ile giriş yap','Sign in with Claude')}
      </a>}
    <p role="status">{capability.link==='configured'?t('Bağlantı ayarlandı; erişim, görsel analiz ve kişisel depolama doğrulanmadı.','Link configured; access, vision and personal storage are unverified.'):t('Manuel sohbet ve JSON aktarımı kullanılabilir.','Manual chat and JSON transfer are available.')}</p>
    {!url && <p>{t('Taramayı açmak için hesabınızdaki Yapıt bağlantısını girin. Bağlantı bu cihazda saklanır.','Enter the Artifact link from your account to open scanning. The link is stored on this device.')}</p>}
    <details><summary>{t('Sohbet için çıkarım talimatı','Extraction prompt for chat')}</summary><textarea readOnly rows={5} value={extractionPrompt} aria-label={t('Çıkarım talimatı','Extraction prompt')}/><button onClick={()=>void navigator.clipboard?.writeText(extractionPrompt).then(()=>setCopied(true)).catch(()=>setCopied(false))}>{t('Talimatı kopyala','Copy prompt')}</button>{copied&&<p role="status">{t('Kopyalandı','Copied')}</p>}</details>
    {online&&<a href="https://claude.ai/" target="_blank" rel="noopener noreferrer">{t('Claude sohbetini aç','Open Claude chat')}</a>}
    <button onClick={local}>{t('Yerel OCR’a dön','Return to local OCR')}</button>
    <ClaudeTransfer t={t} notify={notify} online={online} extraction/>
  </section>
}

const choices:TransferChoice[]=['keep','incoming','merge','separate','skip']
export function ClaudeTransfer({t,notify,online,setup=false,extraction=false}:{t:Translate;notify:(message:string)=>void;online?:boolean;setup?:boolean;extraction?:boolean}){
  const [connected,setConnected]=useState(navigator.onLine)
  useEffect(()=>{
    const change=()=>setConnected(navigator.onLine)
    window.addEventListener('online',change);window.addEventListener('offline',change)
    return()=>{window.removeEventListener('online',change);window.removeEventListener('offline',change)}
  },[])
  const [link,setLink]=useState(loadLink)
  const [text,setText]=useState('')
  const [uncertain,setUncertain]=useState<Record<string,string[]>>({})
  const [includeNotes,setIncludeNotes]=useState(false)
  const [exportSelection,setExportSelection]=useState<string[]|null>(null)
  const [exportCards,setExportCards]=useState<Card[]>([])
  const [preview,setPreview]=useState<{input:TransferInput;archive:Card[]}|null>(null)
  const [decisions,setDecisions]=useState(new Map<string,TransferDecision>())
  const [report,setReport]=useState<TransferReport>()
  useEffect(()=>{let active=true;void cards.toArray().then(rows=>{if(active)setExportCards(rows)}).catch(()=>{});return()=>{active=false}},[report])
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const ready=online??connected
  const url=artifactUrl(link)
  function reset(){setUncertain({});setPreview(null);setDecisions(new Map());setReport(undefined);setError('')}
  async function inspect(value:string){
    reset();setBusy(true)
    try{
      let input:TransferInput
      try{input=inspectTransfer(value)}catch(error){if(!extraction)throw error;const drafts=extractionDrafts(value);input={cards:drafts.map(d=>d.card),invalid:0};setUncertain(Object.fromEntries(drafts.map(d=>[d.card.id,d.uncertain])))}
      setPreview({input,archive:await cards.toArray()})
    }
    catch{setError(t('Aktarım okunamadı. Kartvizit v1 veya Claude analiz JSON biçimini, dosya boyutunu ve cihaz depolamasını kontrol edin.','Could not read the transfer. Check Kartvizit v1 or Claude analysis JSON format, file size and device storage.'))}
    finally{setBusy(false)}
  }
  async function read(file?:File){
    if(!file)return
    reset();setText('')
    if(file.size>transferLimit){setError(t('Dosya 50 MB sınırını aşıyor.','File exceeds 50 MB.'));return}
    setBusy(true)
    try{await inspect(await file.text())}catch{setError(t('Dosya okunamadı.','Could not read file.'))}
    finally{setBusy(false)}
  }
  async function send(mode:'copy'|'download'|'share'){
    setBusy(true);setError('')
    try{
      const value=claudeExport((await cards.toArray()).filter(c=>exportSelection===null||exportSelection.includes(c.id)),{includeNotes})
      if(mode==='copy')await navigator.clipboard.writeText(value)
      else if(await deliver(new File([value],'claudevizit-claude.json',{type:'application/json'}),mode==='share')==='cancelled')return
      notify(t('Fotoğrafsız aktarım hazır.','Photo-free transfer ready.'))
    }catch{setError(t('Aktarım hazırlanamadı. Dosya indirmeyi deneyin.','Could not prepare transfer. Try downloading the file.'))}
    finally{setBusy(false)}
  }
  const plan=useMemo(()=>preview?planTransfer(preview.input,preview.archive,decisions):null,[preview,decisions])
  const needsDecision=plan?.conflicts[0]
  function edit(card:Card){setPreview(old=>old?{...old,input:{...old.input,cards:old.input.cards.map(c=>c.id===card.id?card:c)}}:old);setDecisions(new Map())}
  function exclude(id:string){setPreview(old=>old?{...old,input:{...old.input,cards:old.input.cards.filter(c=>c.id!==id)}}:old);setDecisions(new Map())}
  async function save(){
    if(!preview||needsDecision)return
    if(preview.input.cards.some(c=>!cardSchema.safeParse(c).success)){setError(t('Kart alanlarının biçimini ve uzunluğunu kontrol edin.','Check card field format and length.'));return}
    setBusy(true);setError('')
    try{
      const r=await importClaudeTransfer(preview.input.cards,decisions,preview.input.invalid,preview.archive)
      setReport(r);setPreview(null);setText('');setDecisions(new Map())
    }catch{setError(t('Aktarım kaydedilemedi. Arşiv değiştiyse veya kayıt çöp kutusundaysa JSON’u tekrar inceleyin.','The transfer was not saved. If the archive changed or a record is in trash, review the JSON again.'))}
    finally{setBusy(false)}
  }
  const fieldNames={firstName:t('Ad','First name'),lastName:t('Soyad','Last name'),fullName:t('Tam ad','Full name'),company:t('Şirket','Company'),department:t('Departman','Department'),jobTitle:t('Unvan','Title'),phoneNumbers:t('Telefon','Phone'),emailAddresses:t('E-posta','Email'),websites:t('Web','Websites'),socialLinks:t('Sosyal bağlantılar','Social links'),addresses:t('Adres','Addresses'),notes:t('Not','Notes'),tags:t('Etiket','Tags'),isFavorite:t('Favori','Favorite'),needsReview:t('İnceleme gerekli','Needs review')}
  const choiceName=(choice:TransferChoice)=>({
    keep:t('Mevcut kaydı koru','Keep existing'),incoming:t('Gelen kaydı kullan','Use incoming'),
    merge:t('Birleştir','Merge'),separate:t('Ayrı kayıt oluştur','Create separate card'),skip:t('Atla','Skip')
  }[choice])
  function summary(r:TransferReport){
    return t(`Toplam: ${r.total} · Eklenen: ${r.added} · Güncellenen: ${r.updated} · Atlanan: ${r.skipped} · Mükerrer: ${r.duplicates} · Çakışan: ${r.conflicts} · Geçersiz: ${r.invalid}`,
      `Total: ${r.total} · Added: ${r.added} · Updated: ${r.updated} · Skipped: ${r.skipped} · Duplicates: ${r.duplicates} · Conflicts: ${r.conflicts} · Invalid: ${r.invalid}`)
  }
  return <section className="panel screen-flow claude-transfer" aria-label={t('JSON aktarımı','JSON transfer')}>
    <h2>{t('JSON aktarımı','JSON transfer')}</h2>
    <p>{t('Kartvizit JSON v1 dosyalarını içe ve dışa aktarın. Aktarım cihazda yapılır.','Import and export Kartvizit JSON v1 files on your device.')}</p>
    {setup&&<details><summary>{t('Özel Artifact bağlantısı (isteğe bağlı)','Private Artifact link (optional)')}</summary>
      <label>{t('Claude Artifact bağlantısı','Claude Artifact link')}<input type="url" value={link} onChange={e=>{
        setLink(e.target.value)
        setLocalArtifact(e.target.value)
      }}/></label>
      {link&&!url&&<p role="alert">{t('Geçerli bir Claude Artifact bağlantısı girin.','Enter a valid Claude Artifact link.')}</p>}
    </details>}
    {!ready?<p role="status">{t('İnternet bağlantısı yok. JSON aktarımını kullanabilirsiniz.','No internet connection. JSON transfer is still available.')}</p>
      :url?<a className="button primary" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink/>{t('Claude’da aç','Open in Claude')}</a>
      :null}
    <section className="screen-flow transfer-section">
    <h3>{t('JSON dışa aktar','Export JSON')}</h3>
    <p>{t('Bu aktarım sadece kart alanlarını içerir. Seçili kartlar için arşivin Dışa aktar menüsünü kullanın.','This transfer includes card fields only. For selected cards, use the archive Export menu.')}</p>
    <label><input type="checkbox" checked={includeNotes} onChange={e=>setIncludeNotes(e.target.checked)}/>{t('Not ve etiketleri dahil et (isteğe bağlı)','Include notes and tags (optional)')}</label>
    <details><summary>{t('Aktarılacak kartları seç','Select cards to export')}</summary><label><input type="checkbox" checked={exportSelection===null} onChange={e=>setExportSelection(e.target.checked?null:[])}/>{t('Tüm aktif kartlar','All active cards')}</label>{exportCards.map(c=><label key={c.id}><input type="checkbox" checked={exportSelection===null||exportSelection.includes(c.id)} onChange={e=>setExportSelection(old=>{const ids=old??exportCards.map(x=>x.id);return e.target.checked?[...ids,c.id]:ids.filter(id=>id!==c.id)})}/>{labelOf(c)||c.id}</label>)}</details>
    <p>{t('Fotoğraflar, ham OCR, takipler, kasa ve parolalar dahil değildir. Dosya veya pano yalnızca bu cihazda hazırlanır.','Photos, raw OCR, follow-ups, vault and passwords are excluded. File or clipboard is prepared only on this device.')}</p>
    <div className="actions"><button disabled={busy||exportSelection?.length===0} onClick={()=>void send('download')}><Download/>{t('JSON indir','Download JSON')}</button><button disabled={busy||exportSelection?.length===0} onClick={()=>void send('copy')}><Copy/>{t('JSON kopyala','Copy JSON')}</button>
      {typeof navigator.canShare==='function'&&<button disabled={busy||exportSelection?.length===0} onClick={()=>void send('share')}><Share2/>{t('JSON paylaş','Share JSON')}</button>}</div>
    </section>
    <section className="screen-flow transfer-section">
    <h3>{t('JSON içe aktar','Import JSON')}</h3>
    <label className="button file-button"><Upload/>{t('JSON dosyası seç','Choose JSON file')}<input disabled={busy} type="file" accept=".json,application/json" aria-label={t('Kartvizit JSON dosyası','Kartvizit JSON file')} onChange={e=>{void read(e.target.files?.[0]);e.target.value=''}}/></label>
    <label>{t('Veya JSON yapıştır','Or paste JSON')}<textarea disabled={busy} rows={4} value={text} onChange={e=>{setText(e.target.value);reset()}}/></label>
    <button disabled={busy||!text.trim()} onClick={()=>void inspect(text)}>{t('Aktarımı kontrol et','Validate transfer')}</button>
    {preview&&plan&&<div className="screen-flow"><p className="scan-status" role="status">{t('Önizleme: ','Preview: ')}{summary(plan.report)}. {t('Silmeler aktarılmaz.','Deletions are not transferred.')}</p>
      <ul>{preview.input.cards.slice(0,extraction?20:10).map(c=><li key={c.id}>{labelOf(c)||c.emailAddresses[0]||c.id}{extraction&&<details><summary>{t('Alanları düzenle','Edit fields')}</summary>{c.scanEngine==='claude'&&<p>{t('Kaynak: Claude AI · Kullanıcı incelemesi gerekli','Source: Claude AI · User review required')}</p>}
      {uncertain[c.id]?.length>0&&<p>{t('Şüpheli alanlar','Uncertain fields')}: {uncertain[c.id].join(', ')}</p>}
      {(['firstName','lastName','fullName','company','department','jobTitle','notes'] as const).map(k=><label key={k}>{fieldNames[k]}<input value={c[k]} maxLength={k==='notes'?30000:1500} onChange={e=>edit({...c,[k]:e.target.value})}/></label>)}
      {(['emailAddresses','websites','socialLinks'] as const).map(k=><label key={k}>{fieldNames[k]}<textarea value={c[k].join('\n')} onChange={e=>edit({...c,[k]:e.target.value.split('\n')})}/></label>)}
      <label>{fieldNames.phoneNumbers}<textarea value={c.phoneNumbers.map(p=>p.number).join('\n')} onChange={e=>edit({...c,phoneNumbers:e.target.value.split('\n').map((number,i)=>({number,kind:c.phoneNumbers[i]?.kind??'other'}))})}/></label>
      {c.addresses.map((address,i)=><fieldset key={i}><legend>{fieldNames.addresses} {i+1}</legend>{(['street','city','country','postalCode'] as const).map(k=><label key={k}>{({street:t('Sokak','Street'),city:t('Şehir','City'),country:t('Ülke','Country'),postalCode:t('Posta kodu','Postal code')})[k]}<input value={address[k]} maxLength={1500} onChange={e=>edit({...c,addresses:c.addresses.map((a,j)=>i===j?{...a,[k]:e.target.value}:a)})}/></label>)}<button onClick={()=>edit({...c,addresses:c.addresses.filter((_,j)=>i!==j)})}>{t('Adresi kaldır','Remove address')}</button></fieldset>)}
      <button disabled={c.addresses.length>=100} onClick={()=>edit({...c,addresses:[...c.addresses,{street:'',city:'',country:'',postalCode:''}]})}>{t('Adres ekle','Add address')}</button>
      <button disabled={busy} onClick={()=>exclude(c.id)}>{t('Bu kartı dışarıda bırak','Exclude this card')}</button></details>}</li>)}</ul>
      {preview.input.cards.length>(extraction?20:10)&&<p>{t('Önizlemede ilk kartlar gösteriliyor; tüm geçerli kartlar aktarım kapsamındadır.','Preview shows the first cards; all valid cards are in scope.')}</p>}
      {needsDecision&&<div className="notice screen-flow" key={needsDecision.incoming.id}><p role="alert"><strong>{t('Kartvizit çakışması','Card conflict')}</strong> {t('Aktarmadan önce mevcut ve gelen kaydı karşılaştırıp bir karar seçin.','Compare the existing and incoming cards and choose how to resolve the conflict before importing.')}</p>
        <p>{t('Gelen','Incoming')}: {labelOf(needsDecision.incoming)||needsDecision.incoming.id} · {needsDecision.incoming.company} · {needsDecision.incoming.updatedAt} · {needsDecision.incoming.emailAddresses.join(', ')} · {needsDecision.incoming.phoneNumbers.map(p=>p.number).join(', ')}</p>
        {needsDecision.existing.map(c=><div className="screen-flow" key={c.id}><p>{t('Mevcut','Existing')}: {labelOf(c)||c.id} · {c.company} · {c.updatedAt} · {c.emailAddresses.join(', ')} · {c.phoneNumbers.map(p=>p.number).join(', ')}</p>
          <details><summary>{t('Değişen alanları göster','Show changed fields')}</summary>
            <ul>{compareContact(c,needsDecision.incoming).map(change=><li key={change.field}><strong>{fieldNames[change.field]}:</strong> {change.existing||'—'} → {change.incoming||'—'}</li>)}</ul>
          </details>
          <label>{t('Karar','Decision')}<select aria-label={t('Karar','Decision')} value="" disabled={busy} onChange={e=>{const choice=e.target.value as TransferChoice;if(choices.includes(choice))setDecisions(old=>new Map(old).set(needsDecision.incoming.id,{choice,targetId:c.id,targetState:transferState(c),separateId:crypto.randomUUID()}))}}>
            <option value="">{t('Seçin','Choose')}</option>{choices.map(option=><option key={option} value={option}>{choiceName(option)}</option>)}
          </select></label>
        </div>)}
        {!!decisions.size&&<button disabled={busy} onClick={()=>setDecisions(new Map())}>{t('Kararları sıfırla','Reset decisions')}</button>}
      </div>}
      <div className="actions"><button className="primary" disabled={busy||!!needsDecision||!preview.input.cards.length} onClick={()=>void save()}>{t('Arşive aktar','Import into archive')}</button><button disabled={busy} onClick={reset}>{t('İptal','Cancel')}</button></div>
    </div>}
    {report&&<p className="scan-status" data-state="ready" role="status">{summary(report)}</p>}
    {error&&<p className="notice" role="alert">{error}</p>}
    </section>
  </section>
}
