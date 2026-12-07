import {useEffect,useRef,useState} from 'react'
import {Expand,Pencil} from 'lucide-react'
import type {Translate} from '../../i18n'
import {publicContact,publicName,publicVcf,personalFilename,type PersonalCard} from '../../services/my-card-contract'
import {deliver} from '../../services/file-contract'
import {CardEditorDrawer} from '../card/CardEditorDrawer'
import {QrShareModal} from '../card/QrShareModal'

type Props={
  profile:PersonalCard|undefined
  ready:boolean
  t:Translate
  onChange:(next:PersonalCard)=>void
}

export function ProfileStrip({profile,ready,t,onChange}:Props){
  const [edit,setEdit]=useState(false)
  const [qr,setQr]=useState(false)
  const [status,setStatus]=useState('')
  const [draft,setDraft]=useState<PersonalCard>()
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)

  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current)},[])
  useEffect(()=>{if(!edit)setDraft(undefined)},[edit])

  const live=draft??profile
  if(!ready)return <p className="id-status" role="status">{t('Yükleniyor…','Loading…')}</p>
  if(!live)return <p className="id-status" role="status">{t('Kart hazırlanıyor…','Preparing card…')}</p>

  const c=publicContact(live)
  const name=publicName(c)
  const role=[c.jobTitle,c.company].filter(Boolean).join(' · ')
  const phone=c.phoneNumbers[0]?.number
  const email=c.emailAddresses[0]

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

  async function saveVcf(){
    setStatus('')
    try{
      await deliver(new File([publicVcf(live!)],personalFilename(live!,'.vcf'),{type:'text/vcard'}),false)
      setStatus(t('VCF indirildi — rehber uygulamanızla açın.','VCF downloaded — open with your contacts app.'))
    }catch{setStatus(t('İndirme başarısız.','Download failed.'))}
  }

  return (
    <section className="id-profile" aria-label={t('Kartvizitim','My card')}>
      <div className="id-profile-main">
        <div className="id-profile-text">
          <h1>{name||t('Adınız','Your name')}</h1>
          {role&&<p>{role}</p>}
          <p className="id-profile-meta">{[phone,email].filter(Boolean).join(' · ')||t('İletişim eklemek için düzenleyin','Edit to add contact details')}</p>
        </div>
        <button type="button" className="id-icon-btn id-profile-edit" onClick={()=>setEdit(true)} aria-label={t('Düzenle','Edit')}>
          <Pencil size={16} strokeWidth={1.75}/>
        </button>
      </div>
      <div className="id-profile-actions" role="toolbar" aria-label={t('Kart işlemleri','Card actions')}>
        <button type="button" className="id-primary id-profile-vcf" onClick={()=>void saveVcf()}>{t('Rehbere Kaydet (.vcf)','Save to contacts (.vcf)')}</button>
        <button type="button" className="id-soft-btn" onClick={()=>setQr(true)} aria-label={t('Tam Ekran QR','Full-screen QR')}><Expand size={16}/><span>{t('QR','QR')}</span></button>
        <button type="button" className="id-soft-btn" onClick={()=>setEdit(true)} aria-label={t('Düzenle','Edit')}><Pencil size={16}/><span>{t('Düzenle','Edit')}</span></button>
      </div>
      {status&&<p className="id-status" role="status">{status}</p>}
      <CardEditorDrawer open={edit} profile={live} t={t} onClose={closeEditor} onChange={autoSave}/>
      {qr&&<QrShareModal profile={live} t={t} onClose={()=>setQr(false)}/>}
    </section>
  )
}
