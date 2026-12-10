import {useEffect,useRef} from 'react'
import type {Translate} from '../../i18n'
import {accents,type PersonalCard} from '../../services/my-card-contract'

type Props={
  open:boolean
  profile:PersonalCard
  t:Translate
  onClose:()=>void
  onChange:(next:PersonalCard)=>void
  onSave:()=>void
  saving:boolean
  error:string
}

export function CardEditorDrawer({open,profile,t,onClose,onChange,onSave,saving,error}:Props){
  const panel=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!open)return
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!saving)onClose()}
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[open,onClose,saving])

  useEffect(()=>{if(open)panel.current?.querySelector<HTMLInputElement>('input')?.focus()},[open])

  if(!open)return null

  function setContact<K extends keyof PersonalCard['contact']>(key:K,value:PersonalCard['contact'][K]){
    onChange({...profile,contact:{...profile.contact,[key]:value}})
  }
  function setPhone(value:string){
    const phones=[{number:value,kind:profile.contact.phoneNumbers[0]?.kind??'mobile' as const},...profile.contact.phoneNumbers.slice(1)]
    onChange({...profile,contact:{...profile.contact,phoneNumbers:phones},phones:[profile.phones[0]??true,...profile.phones.slice(1)]})
  }
  function setEmail(value:string){
    const emails=[value,...profile.contact.emailAddresses.slice(1)]
    onChange({...profile,contact:{...profile.contact,emailAddresses:emails},emails:[profile.emails[0]??true,...profile.emails.slice(1)]})
  }
  function setWebsite(value:string){
    setContact('websites',[value,...profile.contact.websites.slice(1)])
  }
  function setLinkedIn(value:string){
    const rest=profile.contact.socialLinks.filter(s=>!/linkedin\.com/i.test(s))
    setContact('socialLinks',value.trim()?[value.trim(),...rest]:rest)
  }

  const linkedIn=profile.contact.socialLinks.find(s=>/linkedin\.com/i.test(s))??''

  return (
    <div className="id-drawer-root" role="presentation">
      <button type="button" className="id-drawer-backdrop" aria-label={t('Kapat','Close')} disabled={saving} onClick={onClose}/>
      <aside ref={panel} className="id-drawer" role="dialog" aria-modal="true" aria-label={t('Kartı düzenle','Edit card')}>
        <header className="id-drawer-head">
          <h2>{t('Kartı düzenle','Edit card')}</h2>
          <button type="button" className="id-icon-btn" disabled={saving} onClick={onClose} aria-label={t('Kapat','Close')}>×</button>
        </header>
        <p className="id-drawer-hint">{t('Bilgileri düzenleyin ve kaydedin.','Edit your details and save.')}</p>
        <form className="id-drawer-form" onSubmit={e=>{e.preventDefault();onSave()}}>
          <label>{t('Ad soyad','Full name')}<input maxLength={300} value={profile.contact.fullName||[profile.contact.firstName,profile.contact.lastName].filter(Boolean).join(' ')} onChange={e=>onChange({...profile,contact:{...profile.contact,fullName:e.target.value,firstName:'',lastName:''}})} autoComplete="name"/></label>
          <label>{t('Ünvan','Title')}<input value={profile.contact.jobTitle} onChange={e=>setContact('jobTitle',e.target.value)}/></label>
          <label>{t('Şirket','Company')}<input value={profile.contact.company} onChange={e=>setContact('company',e.target.value)} autoComplete="organization"/></label>
          <label>{t('Telefon','Phone')}<input type="tel" value={profile.contact.phoneNumbers[0]?.number??''} onChange={e=>setPhone(e.target.value)} autoComplete="tel"/></label>
          <label>{t('E-posta','Email')}<input type="email" value={profile.contact.emailAddresses[0]??''} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
          <label>{t('Web','Website')}<input inputMode="url" value={profile.contact.websites[0]??''} onChange={e=>setWebsite(e.target.value)} autoComplete="url"/></label>
          <label>LinkedIn<input inputMode="url" value={linkedIn} onChange={e=>setLinkedIn(e.target.value)}/></label>
          <fieldset>
            <legend>{t('Renk','Accent')}</legend>
            <div className="id-chip-row id-accents">
              {accents.map(color=>(
                <button key={color} type="button" className={profile.accent===color?'is-active':undefined} style={{background:color}} aria-label={color} onClick={()=>onChange({...profile,accent:color})}/>
              ))}
            </div>
          </fieldset>
          {error&&<p role="alert">{error}</p>}
          <button className="id-primary" disabled={saving} type="submit">{t('Kaydet','Save')}</button>
        </form>
      </aside>
    </div>
  )
}
