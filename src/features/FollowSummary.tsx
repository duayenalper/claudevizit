import {useEffect,useState} from 'react'
import type {Translate} from '../i18n'
import {followGroup,type Follow,type NetworkRecord} from '../services/networking-contract'
import {eventsOf} from '../services/networking-store'
export function useNetworkClock(){
  const [now,setNow]=useState(()=>new Date())
  useEffect(()=>{const refresh=()=>setNow(new Date());const timer=setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh)}},[])
  return now
}
export function FollowSummary({rows,t,open}:{rows:NetworkRecord[];t:Translate;open:()=>void}){
  const now=useNetworkClock()
  const f=rows.filter((r):r is Follow=>r.kind==='follow')
  const event=eventsOf(rows).find(e=>e.collecting)
  return <div className="panel screen-flow"><div className="section-heading"><h2>{t('Profesyonel ilişkiler','Professional networking')}</h2><button onClick={open}>{t('Takipler ve etkinlikler','Follow-ups and events')}</button></div>
    <p>{f.filter(r=>followGroup(r,now)==='today').length} {t('bugünkü takip','due today')} · {f.filter(r=>followGroup(r,now)==='late').length} {t('gecikmiş takip','overdue')}</p>
    {event&&<p>{t('Aktif etkinlik','Active event')}: {event.name}</p>}
  </div>
}
