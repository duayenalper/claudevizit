import {useEffect,useRef} from 'react'
import {ChevronRight} from 'lucide-react'
import type {Translate} from '../../i18n'
import {labelOf,type Card} from '../../services/card-contract'

type Props={
  cards:Card[]|undefined
  t:Translate
  onOpen:(card:Card)=>void
  onScan:()=>void
}

export function ContactDirectory({cards,t,onOpen,onScan}:Props){
  const list=useRef<HTMLDivElement>(null)

  useEffect(()=>{
    const root=list.current
    if(!root)return
    const rows=[...root.querySelectorAll<HTMLElement>('[data-contact-row]')]
    const update=()=>{
      const mid=root.getBoundingClientRect().top+root.clientHeight*0.35
      for(const row of rows){
        const box=row.getBoundingClientRect()
        const delta=(box.top+box.height/2-mid)/220
        const y=Math.max(-10,Math.min(10,delta*-8))
        const scale=1-Math.min(0.06,Math.abs(delta)*0.04)
        row.style.transform=`translate3d(0,${y.toFixed(2)}px,0) scale(${scale.toFixed(3)})`
      }
    }
    update()
    root.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    return()=>{root.removeEventListener('scroll',update);window.removeEventListener('resize',update)}
  },[cards])

  return (
    <section className="id-directory" aria-label={t('Kartvizitler','Business cards')}>
      <header className="id-directory-head">
        <div>
          <h2>{t('Kartvizitler','Business cards')}</h2>
          <p>{t('Taradıklarınız burada birikir.','Scanned cards collect here.')}</p>
        </div>
        <span className="id-directory-count">{cards===undefined?'…':cards.length}</span>
      </header>
      {cards===undefined&&<p className="id-status" role="status">{t('Yükleniyor…','Loading…')}</p>}
      {cards&&!cards.length&&(
        <button type="button" className="id-directory-empty" onClick={onScan}>
          <strong>{t('İlk kartviziti tara','Scan the first card')}</strong>
          <span>{t('Tarama sonrası rehbere eklenir.','It is added to your directory after scanning.')}</span>
        </button>
      )}
      {!!cards?.length&&(
        <div ref={list} className="id-directory-list">
          {cards.map((card,index)=>(
            <button
              key={card.id}
              type="button"
              className="id-directory-row"
              data-contact-row
              style={{animationDelay:`${Math.min(index,8)*40}ms`}}
              onClick={()=>onOpen(card)}
            >
              <span className="id-directory-avatar" aria-hidden="true">{(labelOf(card)||'?').slice(0,1).toUpperCase()}</span>
              <span className="id-directory-meta">
                <strong>{labelOf(card)||t('Adsız kart','Untitled card')}</strong>
                <small>{[card.jobTitle,card.company].filter(Boolean).join(' · ')||card.emailAddresses[0]||card.phoneNumbers[0]?.number||t('Detay için aç','Open for details')}</small>
              </span>
              <ChevronRight size={18} className="id-directory-chevron" aria-hidden="true"/>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
