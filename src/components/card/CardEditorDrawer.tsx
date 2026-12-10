import {useEffect,useRef} from 'react'
import {ContactValues} from './ContactValues'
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
  function setPhones(values:string[],indices:number[]){
    const phones=values.map((number,i)=>({number,kind:profile.contact.phoneNumbers[indices[i]]?.kind??'mobile' as const}))
    onChange({...profile,contact:{...profile.contact,phoneNumbers:phones},phones:indices.map(i=>profile.phones[i]??true)})
  }
  function setEmails(values:string[],indices:number[]){
    onChange({...profile,contact:{...profile.contact,emailAddresses:values},emails:indices.map(i=>profile.emails[i]??true)})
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
          <ContactValues label={t('Telefon','Phone')} type="tel" values={profile.contact.phoneNumbers.map(p=>p.number)} onChange={setPhones} t={t} limit={8} maxLength={300} disabled={saving}/>
          <ContactValues label={t('E-posta','Email')} type="email" values={profile.contact.emailAddresses} onChange={setEmails} t={t} limit={8} maxLength={300} disabled={saving}/>
          <ContactValues label={t('Web','Website')} values={profile.contact.websites} onChange={websites=>setContact('websites',websites)} t={t} limit={8} maxLength={300} disabled={saving}/>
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
