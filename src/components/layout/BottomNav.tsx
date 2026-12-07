import {Mail,QrCode,ScanLine,Settings2,User} from 'lucide-react'
import type {Translate} from '../../i18n'

export type BottomTab='home'|'qr'|'scan'|'signature'|'more'

type Props={
  tab:BottomTab
  onTab:(tab:BottomTab)=>void
  t:Translate
}

const side: {id:Exclude<BottomTab,'scan'>;icon:typeof User;tr:string;en:string}[]=[
  {id:'home',icon:User,tr:'Ben',en:'Me'},
  {id:'qr',icon:QrCode,tr:'QR',en:'QR'},
  {id:'signature',icon:Mail,tr:'İmza',en:'Sign'},
  {id:'more',icon:Settings2,tr:'Daha',en:'More'},
]

export function BottomNav({tab,onTab,t}:Props){
  const left=side.slice(0,2)
  const right=side.slice(2)
  return (
    <nav className="id-bottomnav" aria-label={t('Alt menü','Bottom menu')}>
      {left.map(item=>{
        const Icon=item.icon
        return (
          <button key={item.id} type="button" className={tab===item.id?'is-active':undefined} aria-current={tab===item.id?'page':undefined} onClick={()=>onTab(item.id)}>
            <Icon size={20} strokeWidth={1.85}/>
            <span>{t(item.tr,item.en)}</span>
          </button>
        )
      })}
      <button type="button" className={'id-bottomnav-scan'+(tab==='scan'?' is-active':'')} aria-current={tab==='scan'?'page':undefined} aria-label={t('Kartvizit Tara','Scan business card')} onClick={()=>onTab('scan')}>
        <span className="id-bottomnav-scan-oval">
          <ScanLine size={26} strokeWidth={2.1}/>
        </span>
        <span>{t('Tara','Scan')}</span>
      </button>
      {right.map(item=>{
        const Icon=item.icon
        return (
          <button key={item.id} type="button" className={tab===item.id?'is-active':undefined} aria-current={tab===item.id?'page':undefined} onClick={()=>onTab(item.id)}>
            <Icon size={20} strokeWidth={1.85}/>
            <span>{t(item.tr,item.en)}</span>
          </button>
        )
      })}
    </nav>
  )
}
