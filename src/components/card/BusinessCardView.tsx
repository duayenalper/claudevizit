import {useState} from 'react'
import {Globe,Link,Mail,MessageCircle,Pencil,Phone} from 'lucide-react'
import type {Translate} from '../../i18n'
import {newPersonal,publicContact,publicName,publicVcf,personalFilename,publicLines,type PersonalCard} from '../../services/my-card-contract'
import {deliver} from '../../services/file-contract'
import {dialablePhone,safeUrl} from '../../services/card-contract'
import {CardEditorDrawer} from './CardEditorDrawer'

type Props={
  profile:PersonalCard|undefined
  ready:boolean
  t:Translate
  onChange:(next:PersonalCard)=>Promise<void>
  onQr:()=>void
}


export function BusinessCardView({profile,ready,t,onChange,onQr}:Props){
  const [edit,setEdit]=useState(false)
  const [status,setStatus]=useState('')
  const [draft,setDraft]=useState<PersonalCard>()
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  function openEditor(){
    setDraft(profile??{...newPersonal(),label:'Ben',isDefault:true})
    setError('')
    setEdit(true)
  }
  function closeEditor(){
    if(draft&&JSON.stringify(draft)!==JSON.stringify(profile)&&!confirm(t('Kaydedilmemiş bilgiler silinsin mi?','Discard unsaved details?')))return
    setEdit(false);setDraft(undefined)
  }
  async function save(){
    if(!draft)return
    setSaving(true);setError('')
    try{await onChange(draft);setEdit(false);setDraft(undefined)}
    catch{setError(t('Kaydedilemedi. Adı ve web adreslerini kontrol edin.','Could not save. Check name and website fields.'))}
    finally{setSaving(false)}
  }
  if(!ready)return <p className="id-status" role="status">{t('Yükleniyor…','Loading…')}</p>
  const live=profile
  if(!live)return <section className="id-card-screen"><article className="id-card"><p className="id-card-kicker">{t('Kartvizitim','My card')}</p><h1>{t('Kartvizitinizi oluşturun','Create your business card')}</h1><p className="id-card-role">{t('Bilgilerinizi ekleyin, her zaman yanınızda olsun.','Add your details and keep them with you.')}</p><button className="id-primary" onClick={openEditor}>{t('Kartvizit oluştur','Create card')}</button></article>{draft&&<CardEditorDrawer open={edit} profile={draft} t={t} onClose={closeEditor} onChange={setDraft} onSave={save} saving={saving} error={error}/>}</section>

  const c=publicContact(live)
  const name=publicName(c)
  const phone=c.phoneNumbers[0]?.number
  const email=c.emailAddresses[0]
  const web=c.websites[0]
  const linkedIn=c.socialLinks.find(s=>/linkedin\.com/i.test(s))??c.socialLinks[0]
  const dial=phone?dialablePhone(phone):undefined
  const wa=dial?.startsWith('+')?`https://wa.me/${dial.slice(1)}`:undefined

  async function saveVcf(){
    setStatus('')
    try{
      const result=await deliver(new File([publicVcf(live!)],personalFilename(live!,'.vcf'),{type:'text/vcard'}),true)
      setStatus(result==='cancelled'?'':result==='shared'?t('Paylaşıldı.','Shared.'):t('VCF indirildi.','VCF downloaded.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  return (
    <section className="id-card-screen" aria-label={t('Kartvizitim','My card')}>
      <article className={`id-card`} style={{['--id-accent' as string]:live.accent}}>
        <button type="button" className="id-card-edit" onClick={openEditor} aria-label={t('Düzenle','Edit')}>
          <Pencil size={16} strokeWidth={1.75}/>
        </button>
        <p className="id-card-kicker">{t('Kartvizitim','My card')}</p>
        <h1>{name||t('Ben','Me')}</h1>
        {(c.jobTitle||c.company)&&<p className="id-card-role">{[c.jobTitle,c.company].filter(Boolean).join(' · ')}</p>}
        <div className="id-my-lines">{publicLines(live).filter(v=>v!==name&&v!==c.jobTitle&&v!==c.company).map((v,i)=><span key={i}>{v}</span>)}</div>
        <div className="id-card-actions" aria-label={t('İletişim','Contact')}>
          {dial&&<a className="id-chip-icon" href={`tel:${dial}`} aria-label={t('Telefon','Phone')}><Phone size={18}/></a>}
          {wa&&<a className="id-chip-icon" href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={18}/></a>}
          {email&&<a className="id-chip-icon" href={`mailto:${email}`} aria-label={t('E-posta','Email')}><Mail size={18}/></a>}
          {linkedIn&&safeUrl(linkedIn)&&<a className="id-chip-icon" href={safeUrl(linkedIn)!} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Link size={18}/></a>}
          {web&&safeUrl(web)&&<a className="id-chip-icon" href={safeUrl(web)!} target="_blank" rel="noopener noreferrer" aria-label={t('Web','Web')}><Globe size={18}/></a>}
        </div>
        <div className="id-card-buttons"><button type="button" className="id-primary id-primary-compact" onClick={()=>void saveVcf()}>{t('Kartviziti paylaş (.vcf)','Share card (.vcf)')}</button><button type="button" className="id-secondary" onClick={onQr}>QR</button></div>
        {status&&<p className="id-status" role="status">{status}</p>}
      </article>
      {draft&&<CardEditorDrawer open={edit} profile={draft} t={t} onClose={closeEditor} onChange={setDraft} onSave={save} saving={saving} error={error}/>}
    </section>
  )
}
