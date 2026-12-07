import {useMemo,useState} from 'react'
import type {Translate} from '../../i18n'
import {labelOf,type Card} from '../../services/cards'
import {deliver,makeFile} from '../../services/export'

type Props={
  cards:Card[]
  ready:boolean
  t:Translate
  onOpenTransfer:()=>void
}

export function CollectedCards({cards,ready,t,onOpenTransfer}:Props){
  const [query,setQuery]=useState('')
  const [selected,setSelected]=useState<Set<string>>(new Set())
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(false)

  const filtered=useMemo(()=>{
    const q=query.trim().toLocaleLowerCase()
    if(!q)return cards
    return cards.filter(c=>{
      const hay=[labelOf(c),c.company,c.jobTitle,...c.phoneNumbers.map(p=>p.number),...c.emailAddresses].join(' ').toLocaleLowerCase()
      return hay.includes(q)
    })
  },[cards,query])

  const chosen=filtered.filter(c=>selected.has(c.id))

  function toggle(id:string){
    setSelected(old=>{
      const next=new Set(old)
      if(next.has(id))next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function exportVcf(items:Card[]){
    if(!items.length||busy)return
    setBusy(true);setStatus('')
    try{
      await deliver(await makeFile(items,'vcf'),false)
      setStatus(t('VCF indirildi. iPhone’da dosyayı açın; Android’de Kişiler → içe aktar.','VCF downloaded. On iPhone open the file; on Android use Contacts → import.'))
    }catch{setStatus(t('Dışa aktarma başarısız.','Export failed.'))}
    finally{setBusy(false)}
  }

  return (
    <section className="id-collected" aria-label={t('Toplanan kartvizitler','Collected cards')}>
      <header className="id-section-head">
        <div>
          <h2>{t('Toplananlar','Collected')}</h2>
          <p>{ready?t(`${cards.length} kart · seçip rehbere aktarın`,`${cards.length} cards · select and export to contacts`):t('Yükleniyor…','Loading…')}</p>
        </div>
        <button type="button" className="id-text-btn" onClick={onOpenTransfer}>{t('İçe / Dışa aktar','Import / Export')}</button>
      </header>

      <label className="id-search">
        <span className="sr-only">{t('Ara','Search')}</span>
        <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('Ad, telefon, e-posta…','Name, phone, email…')}/>
      </label>

      {!ready&&<p className="id-status" role="status">{t('Arşiv açılıyor…','Opening archive…')}</p>}
      {ready&&!cards.length&&(
        <p className="id-empty">{t('Henüz kart yok. Tara veya rehberden içe aktar.','No cards yet. Scan or import from contacts.')}</p>
      )}

      {!!filtered.length&&(
        <ul className="id-card-list">
          {filtered.slice(0,80).map(c=>{
            const phone=c.phoneNumbers[0]?.number
            const email=c.emailAddresses[0]
            return (
              <li key={c.id}>
                <label className="id-card-row">
                  <input type="checkbox" checked={selected.has(c.id)} onChange={()=>toggle(c.id)}/>
                  <span className="id-card-row-body">
                    <strong>{labelOf(c)||t('İsimsiz','Unnamed')}</strong>
                    <span>{[c.company||c.jobTitle,phone,email].filter(Boolean).join(' · ')}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}
      {filtered.length>80&&<p className="id-status">{t('İlk 80 sonuç; aramayı daraltın.','First 80 results; refine search.')}</p>}

      <div className="id-collected-actions">
        <button type="button" className="id-soft-btn" disabled={!filtered.length} onClick={()=>setSelected(new Set(filtered.map(c=>c.id)))}>{t('Görünenleri seç','Select visible')}</button>
        <button type="button" className="id-soft-btn" disabled={!selected.size} onClick={()=>setSelected(new Set())}>{t('Temizle','Clear')}</button>
        <button type="button" className="id-primary" disabled={busy||!chosen.length} onClick={()=>void exportVcf(chosen)}>
          {t(`Seçilenleri rehbere (${chosen.length})`,`Export selected (${chosen.length})`)}
        </button>
        <button type="button" className="id-soft-btn" disabled={busy||!cards.length} onClick={()=>void exportVcf(cards)}>{t('Tümünü VCF','All as VCF')}</button>
      </div>
      {status&&<p className="id-status" role="status">{status}</p>}
    </section>
  )
}
