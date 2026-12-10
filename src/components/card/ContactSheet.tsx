import {useEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,Globe,Mail,Phone,X} from 'lucide-react'
import {trashContacts} from '../../services/archive-store'
import {deliver,vcard} from '../../services/file-contract'
import type {Translate} from '../../i18n'
import {dialablePhone,labelOf,safeUrl,type Card} from '../../services/card-contract'

type Props={
  cards:Card[]
  card:Card
  t:Translate
  onClose:()=>void
  onSelect:(card:Card)=>void
  onEdit:(card:Card)=>void
}

export function ContactSheet({cards,card,t,onClose,onSelect,onEdit}:Props){
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)
  const panel=useRef<HTMLElement>(null)
  const index=Math.max(0,cards.findIndex(c=>c.id===card.id))
  const prev=index>0?cards[index-1]:undefined
  const next=index>=0&&index<cards.length-1?cards[index+1]:undefined
  const phone=card.phoneNumbers[0]?.number
  const dial=phone?dialablePhone(phone):undefined
  const email=card.emailAddresses[0]
  const web=card.websites[0]
  const webUrl=web?safeUrl(web):undefined

  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(e.key==='Escape')onClose()
      if(e.key==='ArrowLeft'&&prev)onSelect(prev)
      if(e.key==='ArrowRight'&&next)onSelect(next)
    }
    window.addEventListener('keydown',onKey)
    panel.current?.focus()
    return()=>window.removeEventListener('keydown',onKey)
  },[onClose,onSelect,prev,next])

  return (
    <div className="id-sheet-root" role="presentation">
      <button type="button" className="id-sheet-backdrop" aria-label={t('Kapat','Close')} onClick={onClose}/>
      <aside ref={panel} className="id-contact-sheet" role="dialog" aria-modal="true" aria-label={labelOf(card)||t('Kartvizit','Business card')} tabIndex={-1}>
        <header className="id-contact-sheet-head">
          <button type="button" className="id-icon-btn" disabled={!prev} onClick={()=>prev&&onSelect(prev)} aria-label={t('Önceki','Previous')}><ChevronLeft size={20}/></button>
          <p className="id-contact-sheet-index">{index+1}/{cards.length}</p>
          <button type="button" className="id-icon-btn" disabled={!next} onClick={()=>next&&onSelect(next)} aria-label={t('Sonraki','Next')}><ChevronRight size={20}/></button>
          <button type="button" className="id-icon-btn" onClick={onClose} aria-label={t('Kapat','Close')}><X size={18}/></button>
        </header>
        <article className="id-contact-card" key={card.id}>
          <div className="id-contact-card-mark" aria-hidden="true"/>
          <h2>{labelOf(card)||t('Adsız kart','Untitled card')}</h2>
          {(card.jobTitle||card.company)&&<p className="id-card-role">{[card.jobTitle,card.company].filter(Boolean).join(' · ')}</p>}
          <dl className="id-contact-fields">
            {card.phoneNumbers.filter(p=>p.number.trim()).map((p,i)=>{const number=dialablePhone(p.number);return <div key={'phone'+i}><dt>{t('Telefon','Phone')} {i>0?i+1:''}</dt><dd>{number?<a href={`tel:${number}`}>{p.number}</a>:p.number}</dd></div>})}
            {card.emailAddresses.filter(Boolean).map((value,i)=><div key={'email'+i}><dt>{t('E-posta','Email')} {i>0?i+1:''}</dt><dd><a href={`mailto:${value}`}>{value}</a></dd></div>)}
            {[...card.websites,...card.socialLinks].filter(Boolean).map((value,i)=>{const link=safeUrl(value);return <div key={'web'+i}><dt>{t('Web / sosyal bağlantı','Web / social link')}</dt><dd>{link?<a href={link} target="_blank" rel="noopener noreferrer">{value}</a>:value}</dd></div>})}
            {card.addresses.map((address,i)=><div key={'address'+i}><dt>{t('Adres','Address')}</dt><dd>{[address.street,address.city,address.postalCode,address.country].filter(Boolean).join(', ')}</dd></div>)}
            {card.notes&&<div><dt>{t('Not','Note')}</dt><dd>{card.notes}</dd></div>}
          </dl>
          <div className="id-card-actions">
            {dial&&<a className="id-chip-icon" href={`tel:${dial}`} aria-label={t('Telefon','Phone')}><Phone size={18}/></a>}
            {email&&<a className="id-chip-icon" href={`mailto:${email}`} aria-label={t('E-posta','Email')}><Mail size={18}/></a>}
            {webUrl&&<a className="id-chip-icon" href={webUrl} target="_blank" rel="noopener noreferrer" aria-label={t('Web','Web')}><Globe size={18}/></a>}
          </div>
        </article>
        <div className="id-sheet-actions">
          <button className="id-primary" disabled={busy} onClick={()=>onEdit(card)}>{t('Düzenle','Edit')}</button>
          <button className="id-secondary" disabled={busy} onClick={async()=>{try{await deliver(new File([vcard([card])],'kartvizit.vcf',{type:'text/vcard'}),true)}catch{setStatus(t('Paylaşılamadı.','Could not share.'))}}}>{t('Rehbere kaydet / paylaş','Save to contacts / share')}</button>
          <button className="id-secondary id-delete" disabled={busy} onClick={async()=>{if(!confirm(t('Kartvizit çöp kutusuna taşınsın mı?','Move this card to trash?')))return;setBusy(true);try{await trashContacts([card.id]);onClose()}catch{setStatus(t('Silinemedi.','Could not delete.'));setBusy(false)}}}>{t('Sil','Delete')}</button>
          {status&&<p role="alert">{status}</p>}
        </div>
      </aside>
    </div>
  )
}
