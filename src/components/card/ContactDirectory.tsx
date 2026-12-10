import {useState} from 'react'
import {ChevronRight,Plus,Search} from 'lucide-react'
import type {Translate} from '../../i18n'
import {labelOf,matches,type Card} from '../../services/card-contract'

type Props={cards:Card[]|undefined;t:Translate;onOpen:(card:Card)=>void;onScan:()=>void}

export function ContactDirectory({cards,t,onOpen,onScan}:Props){
  const [query,setQuery]=useState('')
  const rows=cards?.filter(c=>matches(c,query))
  return <section className="id-directory" aria-label={t('Kartvizitler','Business cards')}>
    <header className="id-directory-head">
      <div><h2>{t('Kartvizitlerim','My contacts')} <small>({cards?.length??'…'})</small></h2><p>{t('Tanıştığınız kişiler tek yerde.','Your contacts in one place.')}</p></div>
      <button type="button" className="id-primary id-add" onClick={onScan}><Plus size={20}/>{t('Ekle','Add')}</button>
    </header>
    {!!cards?.length&&<label className="id-search"><Search size={18}/><input type="search" aria-label={t('Kartvizit ara','Search contacts')} placeholder={t('Ad, şirket veya telefon ara','Search name, company or phone')} value={query} onChange={e=>setQuery(e.target.value)}/></label>}
    {cards===undefined&&<p className="id-status" role="status">{t('Yükleniyor…','Loading…')}</p>}
    {cards&&!cards.length&&<div className="id-directory-empty"><strong>{t('Henüz kartvizit yok','No contacts yet')}</strong><span>{t('Ekle ile fotoğraf tarayın veya bilgileri yazın.','Tap Add to scan a photo or enter details.')}</span></div>}
    {rows&&!rows.length&&!!cards?.length&&<p className="id-status">{t('Sonuç bulunamadı.','No results found.')}</p>}
    <div className="id-directory-list">
      {rows?.map(card=><button key={card.id} type="button" className="id-directory-row" data-contact-row onClick={()=>onOpen(card)}>
        <span className="id-directory-avatar" aria-hidden="true">{(labelOf(card)||'?').slice(0,1).toUpperCase()}</span>
        <span className="id-directory-meta"><strong>{labelOf(card)||t('Adsız kart','Untitled card')}</strong><small>{[card.jobTitle,card.company].filter(Boolean).join(' · ')||card.emailAddresses[0]||card.phoneNumbers[0]?.number}</small></span>
        <ChevronRight size={18} className="id-directory-chevron" aria-hidden="true"/>
      </button>)}
    </div>
  </section>
}
