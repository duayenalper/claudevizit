import {Globe,Moon,Sun} from 'lucide-react'
import type {Settings,Translate} from '../../i18n'

export type IdentityTab='card'|'tools'

type Props={
  tab:IdentityTab
  onTab:(tab:IdentityTab)=>void
  settings:Settings
  onSettings:(next:Settings)=>void
  t:Translate
}

export function TopNav({tab,onTab,settings,onSettings,t}:Props){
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
      <div className="id-topnav-brand" aria-label="Claudevizit">Claudevizit</div>
      <nav className="id-topnav-tabs" aria-label={t('Ana navigasyon','Main navigation')}>
        <button type="button" className={tab==='card'?'is-active':undefined} aria-current={tab==='card'?'page':undefined} onClick={()=>onTab('card')}>
          {t('Kartvizitim','My card')}
        </button>
        <button type="button" className={tab==='tools'?'is-active':undefined} aria-current={tab==='tools'?'page':undefined} onClick={()=>onTab('tools')}>
          {t('Araçlar','Tools')}
        </button>
      </nav>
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
