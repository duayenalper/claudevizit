import {useEffect,useState} from 'react'
import {liveQuery} from 'dexie'
import {registerSW} from 'virtual:pwa-register'
import {loadSettings,type Settings} from './i18n'
import {useLocalProfile} from './hooks/useLocalProfile'
import {TopNav} from './components/layout/TopNav'
import {BottomNav,type BottomTab} from './components/layout/BottomNav'
import {BusinessCardView} from './components/card/BusinessCardView'
import {ContactDirectory} from './components/card/ContactDirectory'
import {ContactSheet} from './components/card/ContactSheet'
import {CardScanner} from './components/tools/CardScanner'
import {QrGenerator} from './components/tools/QrGenerator'
import {EmailSignature} from './components/tools/EmailSignature'
import {cards} from './services/cards'
import type {Card} from './services/card-contract'
import type {PersonalCard} from './services/my-card-contract'

/** Primary identity shell routes. Legacy ToolCenter / studio stay on ?tool=tools|my-card for deep links & e2e. */
const identityTools=new Set(['','id-tools','card-scan','qr-tool','email-sig','vcard-tool','avatar-opt'])

function toolFromSearch():BottomTab{
  const id=new URLSearchParams(location.search).get('tool')??''
  if(id==='card-scan')return 'scan'
  if(id==='qr-tool')return 'qr'
  if(id==='email-sig')return 'signature'
  return 'home'
}

export function isIdentityRoute(tool=new URLSearchParams(location.search).get('tool')??''){
  // Share-target handoffs (?incoming=ready|error) stay on the legacy shell that owns IncomingContent.
  if(new URLSearchParams(location.search).has('incoming'))return false
  return identityTools.has(tool)
}

export function IdentityApp(){
  const [settings,setSettings]=useState<Settings>(()=>{
    const current=loadSettings()
    const lang=new URLSearchParams(location.search).get('lang')
    return lang==='en'||lang==='tr'?{...current,language:lang}:current
  })
  const [tab,setTab]=useState<BottomTab>(toolFromSearch)
  const [archive,setArchive]=useState<Card[]>()
  const [selected,setSelected]=useState<Card>()
  const {profile,ready,update}=useLocalProfile()
  const t=(tr:string,en:string)=>settings.language==='tr'?tr:en

  useEffect(()=>{
    document.documentElement.lang=settings.language
    try{localStorage.setItem('kartvizit-settings',JSON.stringify(settings))}catch{/* */}
  },[settings])

  useEffect(()=>{
    document.documentElement.dataset.theme=settings.theme
    for(const meta of document.querySelectorAll<HTMLMetaElement>('meta[data-appearance]')){
      const appearance=meta.dataset.appearance
      meta.media=settings.theme==='system'?`(prefers-color-scheme: ${appearance})`:appearance===settings.theme?'all':'not all'
    }
  },[settings.theme])

  useEffect(()=>{registerSW({immediate:true})},[])

  useEffect(()=>{
    const sub=liveQuery(async()=>{
      const rows=await cards.toArray()
      return rows.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||b.createdAt.localeCompare(a.createdAt))
    }).subscribe({
      next:rows=>setArchive(rows),
      error:()=>setArchive([]),
    })
    return()=>sub.unsubscribe()
  },[])

  function syncUrl(next:BottomTab){
    const url=new URL(location.href)
    if(next==='scan')url.searchParams.set('tool','card-scan')
    else if(next==='qr')url.searchParams.set('tool','qr-tool')
    else if(next==='signature')url.searchParams.set('tool','email-sig')
    else url.searchParams.delete('tool')
    url.searchParams.delete('format')
    if(url.href!==location.href)history.pushState(null,'',url)
  }

  function go(next:BottomTab){
    setTab(next)
    setSelected(undefined)
    syncUrl(next)
    window.scrollTo(0,0)
  }

  useEffect(()=>{
    const onPop=()=>setTab(toolFromSearch())
    window.addEventListener('popstate',onPop)
    return()=>window.removeEventListener('popstate',onPop)
  },[])

  async function persist(next:PersonalCard){
    try{await update(next)}catch{/* stale retries inside hook */}
  }

  function onScanSaved(card:Card){
    setSelected(card)
    setTab('home')
    syncUrl('home')
  }

  return (
    <div className="id-shell id-shell-docked">
      <TopNav settings={settings} onSettings={setSettings} t={t}/>
      <main className="id-main">
        {tab==='home'&&<>
          <BusinessCardView profile={profile} ready={ready} t={t} onChange={persist}/>
          <ContactDirectory
            cards={archive}
            t={t}
            onOpen={setSelected}
            onScan={()=>go('scan')}
          />
        </>}
        {tab==='scan'&&<CardScanner t={t} onBack={()=>go('home')} language={settings.ocr} onSaved={onScanSaved}/>}
        {tab==='qr'&&<QrGenerator t={t} onBack={()=>go('home')} profile={profile}/>}
        {tab==='signature'&&<EmailSignature t={t} onBack={()=>go('home')} profile={profile}/>}
        {tab==='more'&&(
          <section className="id-more-panel" aria-label={t('Daha fazla','More')}>
            <h1>{t('Daha fazla','More')}</h1>
            <p>{t('Tema ve dil üst çubuktan değişir. Gelişmiş stüdyo ve araç kataloğu ayrı ekranda açılır.','Theme and language change from the top bar. Advanced studio and tool catalog open on a separate screen.')}</p>
            <a className="id-primary" href="?tool=home">{t('Gelişmiş ana menü','Advanced home')}</a>
            <a className="id-secondary" href="?tool=my-card">{t('Tam kartvizit stüdyosu','Full card studio')}</a>
          </section>
        )}
      </main>
      <BottomNav tab={tab} onTab={go} t={t}/>
      {selected&&archive&&(
        <ContactSheet
          cards={archive}
          card={selected}
          t={t}
          onClose={()=>setSelected(undefined)}
          onSelect={setSelected}
        />
      )}
    </div>
  )
}
