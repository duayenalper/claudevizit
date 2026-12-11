import {ArrowLeft,Globe,Moon,Sun} from 'lucide-react'
import type {Settings,Translate} from '../../i18n'

type Props={
  settings:Settings
  onSettings:(next:Settings)=>void
  t:Translate
}

export function TopNav({settings,onSettings,t}:Props){
  const theme=settings.theme==='dark'?'dark':settings.theme==='light'?'light':'system'
  const effectiveDark=theme==='dark'||(theme==='system'&&typeof window!=='undefined'&&window.matchMedia('(prefers-color-scheme: dark)').matches)
  function cycleTheme(){
    const order:Settings['theme'][]=['light','dark','system']
    const i=order.indexOf(settings.theme)
    onSettings({...settings,theme:order[(i+1)%order.length]})
  }
  function toggleLang(){
    onSettings({...settings,language:settings.language==='tr'?'en':'tr'})
  }
  return (
    <header className="id-topnav" role="banner">
      <div className="id-topnav-brand"><a className="product-home-link" href={import.meta.env.BASE_URL} aria-label={t('Tüm uygulamalar','All apps')}><ArrowLeft size={20}/></a><img className="product-logo" src={import.meta.env.BASE_URL+'icons/logo.svg'} alt="" width={26} height={26}/>Duayen Cards</div>
      <div className="id-topnav-actions">
        <button type="button" className="id-icon-btn" onClick={cycleTheme} aria-label={t('Tema','Theme')} title={t('Tema','Theme')}>
          {effectiveDark?<Sun size={18} strokeWidth={1.75}/>:<Moon size={18} strokeWidth={1.75}/>}
        </button>
        <button type="button" className="id-icon-btn" onClick={toggleLang} aria-label={t('Dil','Language')} title={settings.language.toUpperCase()}>
          <Globe size={18} strokeWidth={1.75}/><span className="id-lang">{settings.language.toUpperCase()}</span>
        </button>
      </div>
    </header>
  )
}
