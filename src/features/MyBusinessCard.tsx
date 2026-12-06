import {useEffect,useState} from 'react'
import type {Translate} from '../i18n'
import type {Card} from '../services/cards'
import {labelOf} from '../services/cards'
import {accents,newPersonal,personalFields,personalFilename,personalSchema,publicContact,publicLines,publicName,publicText,publicVcf,templates,type PersonalCard,type PersonalField} from '../services/my-card-contract'
import {duplicatePersonal,removePersonal,savePersonal} from '../services/my-card-store'
import {cardCanvas,canvasFile,emailSignatureHtml,meetingBackgroundFile,preparePersonalImage,qrCanvas} from '../services/my-card-render'
import {deliver} from '../services/file-contract'
import {QUICK_CARD_DRAFT_KEY} from './QuickCardWidget'
import {Dialog} from './Dialog'

const fields:Record<PersonalField,[string,string]>={firstName:['Ad','First name'],lastName:['Soyad','Last name'],fullName:['Görünen ad','Display name'],company:['Şirket','Company'],jobTitle:['İş unvanı','Job title'],department:['Departman','Department'],phoneNumbers:['Telefonlar','Phones'],emailAddresses:['E-postalar','Emails'],websites:['Web siteleri','Websites'],addresses:['İş adresleri','Business addresses'],socialLinks:['LinkedIn, Instagram ve diğer bağlantılar','LinkedIn, Instagram and other links'],notes:['Profesyonel açıklama','Professional description']}
const templateLabels={minimal:['Minimal','Minimal'],corporate:['Kurumsal','Corporate'],dark:['Koyu','Dark'],modern:['Modern','Modern']} as const
const privacyGroups=[
  {id:'identity',tr:'Kimlik',en:'Identity',keys:['firstName','lastName','fullName','company','jobTitle','department'] as const},
  {id:'contact',tr:'İletişim',en:'Contact',keys:['phoneNumbers','emailAddresses','websites','addresses'] as const},
  {id:'profile',tr:'Profil',en:'Profile',keys:['socialLinks','notes'] as const},
] as const
type StudioTab='info'|'design'|'privacy'
type Rendered={profile:PersonalCard;card?:File;cardUrl?:string;qr?:File;qrUrl?:string;qrError?:boolean;cardError?:boolean}
function useRendered(profile:PersonalCard|undefined){
  const [result,setResult]=useState<Rendered>()
  useEffect(()=>{
    let active=true
    if(!profile)return
    const timer=setTimeout(()=>{
      void (async()=>{
        const value:Rendered={profile}
        try{const qr=await qrCanvas(profile);value.qr=await canvasFile(qr,personalFilename(profile,'-qr.png'));value.qrUrl=qr.toDataURL('image/png')}catch{value.qrError=true}
        try{const canvas=await cardCanvas(profile);value.card=await canvasFile(canvas,personalFilename(profile,'.png'));value.cardUrl=canvas.toDataURL('image/png')}catch{value.cardError=true
          if(profile.showQr)try{value.cardUrl=(await cardCanvas({...profile,showQr:false})).toDataURL('image/png')}catch{/* no preview */}}
        if(active)setResult(value)
      })()
    },120)
    return()=>{active=false;clearTimeout(timer)}
  },[profile])
  return result?.profile===profile?result:undefined
}
function groupMode(visible:PersonalField[],keys:readonly PersonalField[]){
  const on=keys.filter(key=>visible.includes(key)).length
  return on===keys.length?'all':on===0?'none':'some'
}
function QrView({p,url,t,close,share}:{p:PersonalCard;url:string;t:Translate;close:()=>void;share:()=>void}){
  useEffect(()=>{
    let active=true,lock:WakeLockSentinel|undefined
    async function request(){if(!active||document.visibilityState!=='visible'||!navigator.wakeLock)return;try{const next=await navigator.wakeLock.request('screen');if(!active||document.visibilityState!=='visible')await next.release();else lock=next}catch{/* optional */}}
    function visibility(){if(document.visibilityState==='visible')void request();else {void lock?.release();lock=undefined}}
    void request();document.addEventListener('visibilitychange',visibility)
    return()=>{active=false;document.removeEventListener('visibilitychange',visibility);void lock?.release()}
  },[])
  const c=publicContact(p)
  return <Dialog title={t('QR Kodum','My QR code')} close={close}><div className="personal-qr-full"><h3>{publicName(c)}</h3><p>{[c.company,c.jobTitle].filter(Boolean).join(' · ')}</p><img src={url} alt={t('İletişim bilgileri QR kodu','Contact details QR code')}/><p>{t('Kişi bilgilerini kaydetmek için telefonunuzun kamerasıyla QR kodu okutun. Desteklenmezse VCF paylaşın.','Scan using your phone camera to save the contact. If unsupported, share the VCF.')}</p><div className="actions"><button onClick={share}>{t('VCF paylaş','Share VCF')}</button><button onClick={close}>{t('Kapat','Close')}</button></div></div></Dialog>
}
export function MyBusinessCard({t,profiles,archive}:{t:Translate;profiles:PersonalCard[]|undefined;archive:Card[]}){
  const [id,setId]=useState<string>()
  const [fresh,setFresh]=useState<PersonalCard>()
  const [draft,setDraft]=useState<PersonalCard>()
  const [draftExisting,setDraftExisting]=useState(false)
  const [tab,setTab]=useState<StudioTab>('info')
  const [privacyFine,setPrivacyFine]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const [qrOpen,setQrOpen]=useState(false)
  const [deleteOpen,setDeleteOpen]=useState(false)
  const [source,setSource]=useState('')
  const [sourceQuery,setSourceQuery]=useState('')
  const stored=profiles?.find(c=>c.id===id)??profiles?.find(c=>c.isDefault)??profiles?.[0]
  const p=fresh&&fresh.id===id?fresh:stored
  useEffect(()=>{if(fresh&&profiles?.some(c=>c.id===fresh.id&&c.updatedAt===fresh.updatedAt))setFresh(undefined)},[fresh,profiles])
  useEffect(()=>{
    try{
      const raw=sessionStorage.getItem(QUICK_CARD_DRAFT_KEY)
      if(!raw)return
      sessionStorage.removeItem(QUICK_CARD_DRAFT_KEY)
      const parsed=personalSchema.safeParse(JSON.parse(raw) as unknown)
      if(!parsed.success)return
      setError('');setMessage('')
      setDraftExisting(false)
      setTab('info')
      setDraft(parsed.data)
      setId(parsed.data.id)
    }catch{/* private mode or invalid draft */}
  },[])
  const preview=draft??p
  const rendered=useRendered(preview)
  const update=(patch:Partial<PersonalCard>)=>setDraft(old=>old?{...old,...patch}:old)
  const contact=<K extends keyof PersonalCard['contact']>(key:K,value:PersonalCard['contact'][K])=>setDraft(old=>old?{...old,contact:{...old.contact,[key]:value}}:old)
  function create(){
    setError('');setMessage('');setTab('info');setPrivacyFine(false)
    try{const next=newPersonal(archive.find(c=>c.id===source));setDraftExisting(false);setDraft({...next,label:t('Kartvizitim','My card')})}catch{setError(t('Seçilen arşiv kaydı kişisel kart alan sınırlarını aşıyor. Boş kart oluşturabilirsiniz.','Selected archive record exceeds personal card field limits. Create a blank card instead.'))}
  }
  async function persist(next:PersonalCard,expectedExists=false){
    setBusy(true);setError('')
    try{const saved=await savePersonal(next,expectedExists);setFresh(saved);setId(saved.id);setDraft(undefined);setMessage(t('Kartvizit kaydedildi.','Business card saved.'))}
    catch(error){setError(error instanceof Error&&error.message==='Stale profile'?t('Kartvizit başka bir işlemde değişti veya silindi. Güncel kaydı yeniden açın.','The card was changed or deleted in another operation. Reopen the current card.'):t('Kartvizit kaydedilemedi. Ad/şirket, başlık, web adresleri ve depolama sınırlarını kontrol edin.','Could not save. Check name/company, title, web addresses and storage limits.'))}
    finally{setBusy(false)}
  }
  async function image(file:File|undefined,key:'profileImage'|'companyLogo'){
    if(!file)return
    setBusy(true);setError('')
    try{update({[key]:await preparePersonalImage(file)})}catch{setError(t('Görsel açılamadı. JPEG, PNG veya WebP seçin (en fazla 10 MB).','Could not open image. Choose JPEG, PNG or WebP (up to 10 MB).'))}
    finally{setBusy(false)}
  }
  async function download(file:File,share:boolean){
    setError('');setMessage('')
    try{const result=await deliver(file,share);setMessage(result==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):result==='shared'?t('Sistem paylaşımı tamamlandı; alıcıya ulaştığı doğrulanamaz.','System sharing completed; receipt cannot be verified.'):t('İndirme başlatıldı.','Download started.'))}
    catch{setError(t('Dosya paylaşımı veya indirme başarısız oldu.','File sharing or download failed.'))}
  }
  function vcf(share:boolean){if(preview)void download(new File([publicVcf(preview)],personalFilename(preview,'.vcf'),{type:'text/vcard'}),share)}
  async function shareText(copy:boolean){
    if(!preview)return
    const text=publicText(preview)
    try{if(!copy&&navigator.share&&(!navigator.canShare||navigator.canShare({text}))){await navigator.share({text});setMessage(t('Sistem paylaşımı tamamlandı.','System sharing completed.'))}
      else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);setMessage(t('Metin panoya kopyalandı.','Text copied to clipboard.'))}
      else setMessage(t('Aşağıdaki metni manuel kopyalayabilirsiniz.','Copy the text below manually.'))
    }catch(e){setMessage(e instanceof DOMException&&e.name==='AbortError'?t('Paylaşım iptal edildi.','Sharing cancelled.'):t('Aşağıdaki metni manuel kopyalayabilirsiniz.','Copy the text below manually.'))}
  }
  async function exportSignature(){
    if(!preview)return
    await download(new File([emailSignatureHtml(preview)],personalFilename(preview,'-signature.html'),{type:'text/html'}),false)
  }
  async function exportBackground(){
    if(!preview)return
    setBusy(true);setError('')
    try{await download(await meetingBackgroundFile(preview),false)}
    catch{setError(t('Arka plan görseli hazırlanamadı.','Could not prepare background image.'))}
    finally{setBusy(false)}
  }
  function setGroup(keys:readonly PersonalField[],on:boolean){
    update({visible:on?[...new Set([...draft!.visible,...keys])]:draft!.visible.filter(v=>!(keys as readonly string[]).includes(v))})
  }
  const draftFields=['firstName','lastName','fullName','company','jobTitle','department'] as const
  const publicPreview=preview?publicLines(preview):[]
  const tabs:readonly{id:StudioTab;tr:string;en:string}[]=[{id:'info',tr:'Bilgiler',en:'Details'},{id:'design',tr:'Tasarım',en:'Design'},{id:'privacy',tr:'Gizlilik & Paylaşım',en:'Privacy & sharing'}]
  const previewPanel=preview&&<aside className="studio-preview panel screen-flow">
    <h2>{t('Canlı önizleme','Live preview')}</h2>
    {rendered?.cardUrl?<img className="personal-preview" src={rendered.cardUrl} alt={t('Kartvizit görseli','Business card image')}/>:<p role="status">{rendered?.cardError?t('Görsel hazırlanamadı.','Could not prepare image.'):t('Önizleme hazırlanıyor…','Preparing preview…')}</p>}
    {rendered?.qrError&&<p className="notice">{t('QR oluşturulamadı: veri boş veya fazla uzun. Alanları azaltın ya da VCF paylaşın. QR içermeyen görsel önizlemesi gösterilebilir; PNG için QR seçimini kapatın.','QR unavailable: data is empty or too long. Reduce fields or share VCF. Preview may omit QR; disable QR to export PNG.')}</p>}
    <pre className="personal-text">{publicPreview.join('\n')}</pre>
    <div className="actions studio-share-actions">
      {!draft&&p&&<button className="primary" disabled={!rendered?.qrUrl} onClick={()=>setQrOpen(true)}>{t('QR Kodumu Göster','Show my QR code')}</button>}
      {([['card',t('Kartvizit PNG','Card PNG')],['qr',t('QR PNG','QR PNG')]] as const).map(([key,label])=><span className="actions" key={key}><button disabled={!rendered?.[key]||busy} onClick={()=>rendered?.[key]&&void download(rendered[key]!,false)}>{label} {t('indir','download')}</button><button disabled={!rendered?.[key]||busy} onClick={()=>rendered?.[key]&&void download(rendered[key]!,true)}>{label} {t('paylaş','share')}</button></span>)}
      <button disabled={!publicPreview.length||busy} onClick={()=>vcf(false)}>{t('VCF indir','Download VCF')}</button>
      <button disabled={!publicPreview.length||busy} onClick={()=>vcf(true)}>{t('VCF paylaş','Share VCF')}</button>
      <button disabled={!publicPreview.length||busy} onClick={()=>void shareText(false)}>{t('Metin paylaş','Share text')}</button>
      <button disabled={!publicPreview.length||busy} onClick={()=>void shareText(true)}>{t('Metni kopyala','Copy text')}</button>
      <button disabled={!publicPreview.length||busy} onClick={()=>void exportSignature()}>{t('E-posta imzası HTML','Email signature HTML')}</button>
      <button disabled={!preview||busy} onClick={()=>void exportBackground()}>{t('Meet/Zoom arka planı','Meet/Zoom background')}</button>
    </div>
  </aside>
  return <section className="screen-flow">
    <div className="page-heading"><h1>{t('Kartvizitim','My Business Card')}</h1></div>
    <p>{t('Kendi kartvizitinizi cihazınızda oluşturun. QR kod iletişim bilgilerinin anlık kopyasıdır; daha önce paylaşılmış QR kodlar güncellenmez.','Create your own card on your device. QR codes contain a snapshot of contact details; previously shared codes do not update.')}</p>
    {profiles===undefined?<p role="status">{t('Kartvizitler yükleniyor…','Loading cards…')}</p>:!draft&&<div className="studio-split">
      <div className="studio-editor panel screen-flow">
        {p?<><label>{t('Aktif kartvizit','Active card')}<select aria-label={t('Aktif kartvizit','Active card')} value={p.id} onChange={e=>{setFresh(undefined);setId(e.target.value);setMessage('')}}>{profiles.map(c=><option key={c.id} value={c.id}>{c.label}{c.isDefault?' ★':''}</option>)}</select></label><div className="actions"><button onClick={()=>{setDraftExisting(true);setTab('info');setPrivacyFine(false);setDraft(structuredClone(p))}}>{t('Kartviziti düzenle','Edit business card')}</button><button disabled={busy} onClick={()=>void persist({...duplicatePersonal(p),label:p.label.slice(0,90)+t(' • kopya',' • copy')})}>{t('Çoğalt','Duplicate')}</button><button disabled={busy||p.isDefault} onClick={()=>void persist({...p,isDefault:true},true)}>{t('Varsayılan yap','Set default')}</button><button className="danger" onClick={()=>setDeleteOpen(true)}>{t('Kartviziti sil','Delete business card')}</button></div></>:<div className="personal-example"><strong>{t('Örnek Kartvizit','Example Business Card')}</strong><span>{t('Ad Soyad · Mesleki unvan','Full name · Professional title')}</span></div>}
        {!!archive.length&&<label>{t('Arşiv şablonu ara','Search archive template')}<input type="search" value={sourceQuery} onChange={e=>setSourceQuery(e.target.value)}/></label>}<label>{t('İsteğe bağlı arşiv şablonu','Optional archive template')}<select value={source} onChange={e=>setSource(e.target.value)}><option value="">{t('Boş kartvizit','Blank card')}</option>{archive.filter(c=>c.id===source||labelOf(c).toLocaleLowerCase(t('tr','en')).includes(sourceQuery.toLocaleLowerCase(t('tr','en')))).slice(0,100).map(c=><option key={c.id} value={c.id}>{labelOf(c)||c.id}</option>)}</select></label>{archive.length>100&&<p>{t('İlk 100 eşleşme gösterilir; arama yapabilirsiniz.','First 100 matches shown; use search.')}</p>}
        <button className="primary" disabled={busy} onClick={create}>{p?t('Yeni kartvizit oluştur','Create new business card'):t('Kartvizitimi Oluştur','Create my business card')}</button>
      </div>
      {previewPanel}
    </div>}
    {draft&&<div className="studio-split">
      <div className="studio-editor panel screen-flow">
        <h2>{t('Kartvizit düzenleme','Business card editor')}</h2>
        <div className="studio-tabs" role="tablist" aria-label={t('Stüdyo sekmeleri','Studio tabs')}>
          {tabs.map(item=><button key={item.id} type="button" role="tab" aria-selected={tab===item.id} className={tab===item.id?'active':''} onClick={()=>setTab(item.id)}>{t(item.tr,item.en)}</button>)}
        </div>
        {tab==='info'&&<div className="screen-flow" role="tabpanel">
          <label>{t('Kartvizit başlığı','Card label')}<input maxLength={100} value={draft.label} onChange={e=>update({label:e.target.value})}/></label>
          <div className="form-grid">{draftFields.map(key=><label key={key}>{t(...fields[key])}<input maxLength={300} value={draft.contact[key]} onChange={e=>contact(key,e.target.value)}/></label>)}</div>
          <h3>{t('Telefonlar','Phone numbers')}</h3>
          {draft.contact.phoneNumbers.map((phone,i)=><div className="form-grid" key={i}><label>{t('Telefon','Phone')} {i+1}<input type="tel" maxLength={300} value={phone.number} onChange={e=>contact('phoneNumbers',draft.contact.phoneNumbers.map((v,j)=>i===j?{...v,number:e.target.value}:v))}/></label><label>{t('Telefon türü','Phone type')}<select value={phone.kind} onChange={e=>contact('phoneNumbers',draft.contact.phoneNumbers.map((v,j)=>i===j?{...v,kind:e.target.value as typeof phone.kind}:v))}>{(['mobile','work','fax','other'] as const).map(k=><option key={k} value={k}>{({mobile:t('Cep','Mobile'),work:t('İş','Work'),fax:t('Faks','Fax'),other:t('Diğer','Other')})[k]}</option>)}</select></label><label className="check"><input type="checkbox" checked={draft.phones[i]===true} onChange={e=>update({phones:draft.phones.map((v,j)=>i===j?e.target.checked:v)})}/>{t('Telefonu paylaş','Share phone')} {i+1}</label><button onClick={()=>update({contact:{...draft.contact,phoneNumbers:draft.contact.phoneNumbers.filter((_,j)=>i!==j)},phones:draft.phones.filter((_,j)=>i!==j)})}>{t('Telefonu kaldır','Remove phone')}</button></div>)}
          <button disabled={draft.contact.phoneNumbers.length>=8} onClick={()=>update({contact:{...draft.contact,phoneNumbers:[...draft.contact.phoneNumbers,{number:'',kind:'mobile'}]},phones:[...draft.phones,true]})}>{t('Telefon ekle','Add phone')}</button>
          <h3>{t('E-posta adresleri','Email addresses')}</h3>
          {draft.contact.emailAddresses.map((email,i)=><div className="form-grid" key={i}><label>{t('E-posta','Email')} {i+1}<input type="email" maxLength={300} value={email} onChange={e=>contact('emailAddresses',draft.contact.emailAddresses.map((v,j)=>i===j?e.target.value:v))}/></label><label className="check"><input type="checkbox" checked={draft.emails[i]===true} onChange={e=>update({emails:draft.emails.map((v,j)=>i===j?e.target.checked:v)})}/>{t('E-postayı paylaş','Share email')} {i+1}</label><button onClick={()=>update({contact:{...draft.contact,emailAddresses:draft.contact.emailAddresses.filter((_,j)=>i!==j)},emails:draft.emails.filter((_,j)=>i!==j)})}>{t('E-postayı kaldır','Remove email')}</button></div>)}
          <button disabled={draft.contact.emailAddresses.length>=8} onClick={()=>update({contact:{...draft.contact,emailAddresses:[...draft.contact.emailAddresses,'']},emails:[...draft.emails,true]})}>{t('E-posta ekle','Add email')}</button>
          {(['websites','socialLinks'] as const).map(key=><label key={key}>{t(...fields[key])} ({t('satır başına bir','one per line')})<textarea maxLength={2407} rows={3} value={draft.contact[key].join('\n')} onChange={e=>contact(key,e.target.value.split('\n'))}/></label>)}
          {draft.contact.addresses.map((address,i)=><div key={i} className="form-grid">{(['street','city','postalCode','country'] as const).map(key=><label key={key}>{({street:t('Adres','Address'),city:t('Şehir','City'),postalCode:t('Posta kodu','Postal code'),country:t('Ülke','Country')})[key]} {i+1}<input value={address[key]} maxLength={300} onChange={e=>contact('addresses',draft.contact.addresses.map((a,j)=>i===j?{...a,[key]:e.target.value}:a))}/></label>)}<button onClick={()=>contact('addresses',draft.contact.addresses.filter((_,j)=>i!==j))}>{t('Adresi kaldır','Remove address')}</button></div>)}
          <button disabled={draft.contact.addresses.length>=2} onClick={()=>contact('addresses',[...draft.contact.addresses,{street:'',city:'',postalCode:'',country:''}])}>{t('Adres ekle','Add address')}</button>
          <label>{t(...fields.notes)}<textarea maxLength={600} rows={3} value={draft.contact.notes} onChange={e=>contact('notes',e.target.value)}/></label>
        </div>}
        {tab==='design'&&<div className="screen-flow" role="tabpanel">
          <label>{t('Şablon','Template')}<select aria-label={t('Şablon','Template')} value={draft.template} onChange={e=>update({template:e.target.value as PersonalCard['template']})}>{templates.map(key=><option key={key} value={key}>{t(templateLabels[key][0],templateLabels[key][1])}</option>)}</select></label>
          <div className="personal-colors" role="group" aria-label={t('Vurgu rengi','Accent color')}>{accents.map(color=><button key={color} aria-label={color} aria-pressed={draft.accent===color} style={{background:color}} onClick={()=>update({accent:color})}/>)}</div>
          <label>{t('Özel renk','Custom color')}<input type="color" value={draft.accent} onChange={e=>update({accent:e.target.value})}/></label>
          {(['profileImage','companyLogo'] as const).map(key=><div className="actions" key={key}><label className="button file-button">{key==='profileImage'?t('Profil fotoğrafı','Profile photo'):t('Şirket logosu','Company logo')}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} aria-label={key==='profileImage'?t('Profil fotoğrafı','Profile photo'):t('Şirket logosu','Company logo')} onChange={e=>{void image(e.currentTarget.files?.[0],key);e.currentTarget.value=''}}/></label>{draft[key]&&<button onClick={()=>update({[key]:undefined})}>{key==='profileImage'?t('Fotoğrafı kaldır','Remove photo'):t('Logoyu kaldır','Remove logo')}</button>}</div>)}
          {([['showPhoto',t('Fotoğrafı göster','Show photo')],['showLogo',t('Logoyu göster','Show logo')],['showQr',t('Görselde QR göster','Show QR on image')]] as const).map(([key,label])=><label className="check" key={key}><input type="checkbox" checked={draft[key]} onChange={e=>update({[key]:e.target.checked})}/>{label}</label>)}
        </div>}
        {tab==='privacy'&&<div className="screen-flow" role="tabpanel">
          <p>{t('Görünen ad, ad veya soyad gizlendiğinde paylaşılmaz.','Display name is omitted when first or last name is hidden.')}</p>
          <div className="privacy-groups">
            {privacyGroups.map(group=>{
              const mode=groupMode(draft.visible,group.keys)
              return <label className="check privacy-group" key={group.id}>
                <input type="checkbox" checked={mode==='all'} ref={el=>{if(el)el.indeterminate=mode==='some'}} onChange={e=>setGroup(group.keys,e.target.checked)}/>
                <span><strong>{t(group.tr,group.en)}</strong><small>{mode==='all'?t('Tümü açık','All on'):mode==='none'?t('Tümü kapalı','All off'):t('Karışık','Mixed')}</small></span>
              </label>
            })}
          </div>
          <button type="button" className="soft" aria-expanded={privacyFine} onClick={()=>setPrivacyFine(v=>!v)}>{privacyFine?t('İnce ayarı gizle','Hide fine-tuning'):t('İnce ayar','Fine-tuning')}</button>
          {privacyFine&&<div className="form-grid">{personalFields.map(key=><label className="check" key={key}><input type="checkbox" checked={draft.visible.includes(key)} onChange={e=>update({visible:e.target.checked?[...draft.visible,key]:draft.visible.filter(v=>v!==key)})}/>{t(...fields[key])}</label>)}</div>}
        </div>}
        <div className="actions"><button className="primary" disabled={busy} onClick={()=>void persist(draft,draftExisting)}>{t('Kartviziti kaydet','Save business card')}</button><button disabled={busy} onClick={()=>setDraft(undefined)}>{t('İptal','Cancel')}</button></div>
      </div>
      {previewPanel}
    </div>}
    {error&&<p role="alert" className="notice">{error}</p>}{message&&<p role="status">{message}</p>}
    {qrOpen&&p&&rendered?.qrUrl&&<QrView p={p} url={rendered.qrUrl} t={t} close={()=>setQrOpen(false)} share={()=>vcf(true)}/>}
    {deleteOpen&&p&&<Dialog title={t('Kartviziti sil','Delete business card')} close={()=>setDeleteOpen(false)}><p>{p.label} {t('kalıcı olarak silinecek.','will be permanently deleted.')}</p><div className="actions"><button onClick={()=>setDeleteOpen(false)}>{t('İptal','Cancel')}</button><button className="danger" onClick={()=>{setBusy(true);void removePersonal(p.id).then(()=>{setDeleteOpen(false);setFresh(undefined);setId(undefined)}).catch(()=>setError(t('Silinemedi.','Could not delete.'))).finally(()=>setBusy(false))}}>{t('Silmeyi onayla','Confirm deletion')}</button></div></Dialog>}
  </section>
}
