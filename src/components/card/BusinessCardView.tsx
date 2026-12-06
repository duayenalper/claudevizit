import {useEffect,useRef,useState} from 'react'
import {Camera,Copy,Expand,Globe,Link,Mail,MessageCircle,Pencil,Phone} from 'lucide-react'
import type {Translate} from '../../i18n'
import {publicContact,publicName,publicVcf,personalFilename,type PersonalCard} from '../../services/my-card-contract'
import {deliver} from '../../services/file-contract'
import {safeUrl} from '../../services/card-contract'
import {CardEditorDrawer} from './CardEditorDrawer'
import {QrShareModal} from './QrShareModal'

type Props={
  profile:PersonalCard|undefined
  ready:boolean
  t:Translate
  onChange:(next:PersonalCard)=>void
  onScan:()=>void
}

function digits(phone:string){return phone.replace(/[^\d+]/g,'')}

export function BusinessCardView({profile,ready,t,onChange,onScan}:Props){
  const [edit,setEdit]=useState(false)
  const [qr,setQr]=useState(false)
  const [status,setStatus]=useState('')
  const [draft,setDraft]=useState<PersonalCard>()
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)

  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[])
  useEffect(()=>{if(!edit)setDraft(undefined)},[edit])

  const live=draft??profile

  function autoSave(next:PersonalCard){
    setDraft(next)
    if(timer.current)clearTimeout(timer.current)
    timer.current=setTimeout(()=>{void onChange(next)},220)
  }

  function closeEditor(){
    if(timer.current){clearTimeout(timer.current);timer.current=undefined}
    if(draft)void onChange(draft)
    setEdit(false)
  }

  if(!ready)return <p className="id-status" role="status">{t('Yükleniyor…','Loading…')}</p>
  if(!live)return <p className="id-status" role="status">{t('Kart hazırlanıyor…','Preparing card…')}</p>

  const c=publicContact(live)
  const name=publicName(c)
  const phone=c.phoneNumbers[0]?.number
  const email=c.emailAddresses[0]
  const web=c.websites[0]
  const linkedIn=c.socialLinks.find(s=>/linkedin\.com/i.test(s))??c.socialLinks[0]
  const wa=phone?`https://wa.me/${digits(phone).replace(/^\+/,'')}`:undefined

  async function saveVcf(){
    setStatus('')
    try{
      await deliver(new File([publicVcf(live!)],personalFilename(live!,'.vcf'),{type:'text/vcard'}),false)
      setStatus(t('VCF indirildi.','VCF downloaded.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  async function copyLink(){
    const target=web&&safeUrl(web)?web:email?`mailto:${email}`:publicVcf(live!)
    try{
      await navigator.clipboard.writeText(target)
      setStatus(t('Kopyalandı.','Copied.'))
    }catch{setStatus(t('Kopyalanamadı.','Could not copy.'))}
  }

  return (
    <section className="id-card-screen" aria-label={t('Kartvizitim','My card')}>
      <article className={`id-card id-card-${live.template}`} style={{['--id-accent' as string]:live.accent}}>
        <button type="button" className="id-card-edit" onClick={()=>setEdit(true)} aria-label={t('Düzenle','Edit')}>
          <Pencil size={16} strokeWidth={1.75}/>
        </button>
        {live.showPhoto&&live.profileImage?<img className="id-card-photo" src={live.profileImage} alt=""/>:<div className="id-card-avatar" aria-hidden="true">{(name||'C').slice(0,1).toUpperCase()}</div>}
        <h1>{name||t('Adınız','Your name')}</h1>
        {(c.jobTitle||c.company)&&<p className="id-card-role">{[c.jobTitle,c.company].filter(Boolean).join(' · ')}</p>}
        <div className="id-card-actions" aria-label={t('İletişim','Contact')}>
          {phone&&<a className="id-chip-icon" href={`tel:${digits(phone)}`} aria-label={t('Telefon','Phone')}><Phone size={18}/></a>}
          {wa&&<a className="id-chip-icon" href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={18}/></a>}
          {email&&<a className="id-chip-icon" href={`mailto:${email}`} aria-label={t('E-posta','Email')}><Mail size={18}/></a>}
          {linkedIn&&safeUrl(linkedIn)&&<a className="id-chip-icon" href={safeUrl(linkedIn)!} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><Link size={18}/></a>}
          {web&&safeUrl(web)&&<a className="id-chip-icon" href={safeUrl(web)!} target="_blank" rel="noopener noreferrer" aria-label={t('Web','Web')}><Globe size={18}/></a>}
        </div>
        <button type="button" className="id-primary" onClick={()=>void saveVcf()}>{t('Rehbere Kaydet (.vcf)','Save to contacts (.vcf)')}</button>
        <p className="id-privacy">{t('Verileriniz cihazınızda saklanır; AI tarama yalnızca seçtiğinizde çalışır.','Your data stays on this device; AI scan runs only when you choose.')}</p>
      </article>

      <div className="id-card-bar" role="toolbar" aria-label={t('Paylaşım','Sharing')}>
        <button type="button" onClick={()=>setQr(true)} aria-label={t('Tam Ekran QR','Full-screen QR')}><Expand size={20}/><span>{t('QR','QR')}</span></button>
        <button type="button" onClick={()=>void copyLink()} aria-label={t('Link Kopyala','Copy link')}><Copy size={20}/><span>{t('Kopyala','Copy')}</span></button>
        <button type="button" onClick={onScan} aria-label={t('Kart Tara','Scan card')}><Camera size={20}/><span>{t('Tara','Scan')}</span></button>
      </div>
      {status&&<p className="id-status" role="status">{status}</p>}

      <CardEditorDrawer open={edit} profile={live} t={t} onClose={closeEditor} onChange={autoSave}/>
      {qr&&<QrShareModal profile={live} t={t} onClose={()=>setQr(false)}/>}
    </section>
  )
}
