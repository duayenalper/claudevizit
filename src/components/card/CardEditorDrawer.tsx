import {useEffect,useRef} from 'react'
import type {Translate} from '../../i18n'
import {accents,templates,type PersonalCard} from '../../services/my-card-contract'
import {preparePersonalImage} from '../../services/my-card-render'

type Props={
  open:boolean
  profile:PersonalCard
  t:Translate
  onClose:()=>void
  onChange:(next:PersonalCard)=>void
}

export function CardEditorDrawer({open,profile,t,onClose,onChange}:Props){
  const panel=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!open)return
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()}
    window.addEventListener('keydown',onKey)
    panel.current?.querySelector<HTMLElement>('input,textarea,select,button')?.focus()
    return()=>window.removeEventListener('keydown',onKey)
  },[open,onClose])

  if(!open)return null

  function setContact<K extends keyof PersonalCard['contact']>(key:K,value:PersonalCard['contact'][K]){
    onChange({...profile,contact:{...profile.contact,[key]:value}})
  }
  function setPhone(value:string){
    const phones=value.trim()?[{number:value.trim(),kind:'mobile' as const}]:[]
    onChange({...profile,contact:{...profile.contact,phoneNumbers:phones},phones:phones.map(()=>true)})
  }
  function setEmail(value:string){
    const emails=value.trim()?[value.trim()]:[]
    onChange({...profile,contact:{...profile.contact,emailAddresses:emails},emails:emails.map(()=>true)})
  }
  function setWebsite(value:string){
    setContact('websites',value.trim()?[value.trim()]:[])
  }
  function setLinkedIn(value:string){
    const rest=profile.contact.socialLinks.filter(s=>!/linkedin\.com/i.test(s))
    setContact('socialLinks',value.trim()?[value.trim(),...rest]:rest)
  }
  async function onPhoto(file:File|undefined){
    if(!file)return
    try{
      const data=await preparePersonalImage(file)
      onChange({...profile,profileImage:data,showPhoto:true})
    }catch{/* ignore invalid image */}
  }

  const linkedIn=profile.contact.socialLinks.find(s=>/linkedin\.com/i.test(s))??''

  return (
    <div className="id-drawer-root" role="presentation">
      <button type="button" className="id-drawer-backdrop" aria-label={t('Kapat','Close')} onClick={onClose}/>
      <aside ref={panel} className="id-drawer" role="dialog" aria-modal="true" aria-label={t('Kartı düzenle','Edit card')}>
        <header className="id-drawer-head">
          <h2>{t('Kartı düzenle','Edit card')}</h2>
          <button type="button" className="id-icon-btn" onClick={onClose} aria-label={t('Kapat','Close')}>×</button>
        </header>
        <p className="id-drawer-hint">{t('Değişiklikler anında kaydedilir.','Changes save automatically.')}</p>
        <div className="id-drawer-form">
          <label>{t('Ad','First name')}<input value={profile.contact.firstName} onChange={e=>setContact('firstName',e.target.value)} autoComplete="given-name"/></label>
          <label>{t('Soyad','Last name')}<input value={profile.contact.lastName} onChange={e=>setContact('lastName',e.target.value)} autoComplete="family-name"/></label>
          <label>{t('Görünen ad','Display name')}<input value={profile.contact.fullName} onChange={e=>setContact('fullName',e.target.value)} autoComplete="name"/></label>
          <label>{t('Ünvan','Title')}<input value={profile.contact.jobTitle} onChange={e=>setContact('jobTitle',e.target.value)}/></label>
          <label>{t('Şirket','Company')}<input value={profile.contact.company} onChange={e=>setContact('company',e.target.value)} autoComplete="organization"/></label>
          <label>{t('Telefon','Phone')}<input type="tel" value={profile.contact.phoneNumbers[0]?.number??''} onChange={e=>setPhone(e.target.value)} autoComplete="tel"/></label>
          <label>{t('E-posta','Email')}<input type="email" value={profile.contact.emailAddresses[0]??''} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
          <label>{t('Web','Website')}<input type="url" value={profile.contact.websites[0]??''} onChange={e=>setWebsite(e.target.value)} autoComplete="url"/></label>
          <label>LinkedIn<input type="url" value={linkedIn} onChange={e=>setLinkedIn(e.target.value)}/></label>
          <details>
            <summary>{t('İsteğe bağlı görünüm','Optional appearance')}</summary>
            <label>{t('Profil fotoğrafı','Profile photo')}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value='';void onPhoto(f)}}/>
            </label>
            <fieldset>
              <legend>{t('Şablon','Template')}</legend>
              <div className="id-chip-row">
                {templates.map(tpl=>(
                  <button key={tpl} type="button" className={profile.template===tpl?'is-active':undefined} onClick={()=>onChange({...profile,template:tpl})}>{tpl}</button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>{t('Renk','Accent')}</legend>
              <div className="id-chip-row id-accents">
                {accents.map(color=>(
                  <button key={color} type="button" className={profile.accent===color?'is-active':undefined} style={{background:color}} aria-label={color} onClick={()=>onChange({...profile,accent:color})}/>
                ))}
              </div>
            </fieldset>
          </details>
        </div>
      </aside>
    </div>
  )
}
