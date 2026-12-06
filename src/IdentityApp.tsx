import {useEffect,useState} from 'react'
import {registerSW} from 'virtual:pwa-register'
import {loadSettings,type Settings} from './i18n'
import {useLocalProfile} from './hooks/useLocalProfile'
import {TopNav,type IdentityTab} from './components/layout/TopNav'
import {BusinessCardView} from './components/card/BusinessCardView'
import {ToolsGrid,type ToolId} from './components/tools/ToolsGrid'
import {CardScanner} from './components/tools/CardScanner'
import {QrGenerator} from './components/tools/QrGenerator'
import {EmailSignature} from './components/tools/EmailSignature'
import {VCardTool} from './components/tools/VCardTool'
import {AvatarOptimizer} from './components/tools/AvatarOptimizer'
import type {PersonalCard} from './services/my-card-contract'

/** Primary identity shell routes. Legacy ToolCenter / studio stay on ?tool=tools|my-card for deep links & e2e. */
const identityTools=new Set(['','id-tools','card-scan','qr-tool','email-sig','vcard-tool','avatar-opt'])

function toolFromSearch():{tab:IdentityTab;tool?:ToolId}{
  const id=new URLSearchParams(location.search).get('tool')??''
  if(id==='id-tools')return {tab:'tools'}
  if(id==='card-scan')return {tab:'tools',tool:'scan'}
  if(id==='qr-tool')return {tab:'tools',tool:'qr'}
  if(id==='email-sig')return {tab:'tools',tool:'signature'}
  if(id==='vcard-tool')return {tab:'tools',tool:'vcard'}
  if(id==='avatar-opt')return {tab:'tools',tool:'avatar'}
  return {tab:'card'}
}

export function isIdentityRoute(tool=new URLSearchParams(location.search).get('tool')??''){
  // Share-target handoffs (?incoming=ready|error) stay on the legacy shell that owns IncomingContent.
  if(new URLSearchParams(location.search).has('incoming'))return false
  return identityTools.has(tool)
}

export function IdentityApp(){
  const initial=toolFromSearch()
  const [settings,setSettings]=useState<Settings>(()=>{
    const current=loadSettings()
    const lang=new URLSearchParams(location.search).get('lang')
    return lang==='en'||lang==='tr'?{...current,language:lang}:current
  })
  const [tab,setTab]=useState<IdentityTab>(initial.tab)
  const [tool,setTool]=useState<ToolId|undefined>(initial.tool)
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

  useEffect(()=>{
    registerSW({immediate:true})
  },[])

  function syncUrl(nextTab:IdentityTab,nextTool?:ToolId){
    const url=new URL(location.href)
    if(nextTool==='scan')url.searchParams.set('tool','card-scan')
    else if(nextTool==='qr')url.searchParams.set('tool','qr-tool')
    else if(nextTool==='signature')url.searchParams.set('tool','email-sig')
    else if(nextTool==='vcard')url.searchParams.set('tool','vcard-tool')
    else if(nextTool==='avatar')url.searchParams.set('tool','avatar-opt')
    else if(nextTab==='tools')url.searchParams.set('tool','id-tools')
    else{url.searchParams.delete('tool')}
    url.searchParams.delete('format')
    if(url.href!==location.href)history.pushState(null,'',url)
  }

  function goTab(next:IdentityTab){
    setTab(next)
    setTool(undefined)
    syncUrl(next)
    window.scrollTo(0,0)
  }

  function openTool(id:ToolId){
    setTab('tools')
    setTool(id)
    syncUrl('tools',id)
    window.scrollTo(0,0)
  }

  function closeTool(){
    setTool(undefined)
    syncUrl('tools')
  }

  useEffect(()=>{
    const onPop=()=>{
      const next=toolFromSearch()
      setTab(next.tab)
      setTool(next.tool)
    }
    window.addEventListener('popstate',onPop)
    return()=>window.removeEventListener('popstate',onPop)
  },[])

  async function persist(next:PersonalCard){
    try{await update(next)}catch{/* stale retries inside hook */}
  }

  return (
    <div className="id-shell">
      <TopNav tab={tab} onTab={goTab} settings={settings} onSettings={setSettings} t={t}/>
      <main className="id-main">
        {tab==='card'&&!tool&&(
          <BusinessCardView
            profile={profile}
            ready={ready}
            t={t}
            onChange={persist}
            onScan={()=>openTool('scan')}
          />
        )}
        {tab==='tools'&&!tool&&<ToolsGrid t={t} onOpen={openTool}/>}
        {tool==='scan'&&<CardScanner t={t} onBack={closeTool} language={settings.ocr}/>}
        {tool==='qr'&&<QrGenerator t={t} onBack={closeTool} profile={profile}/>}
        {tool==='signature'&&<EmailSignature t={t} onBack={closeTool} profile={profile}/>}
        {tool==='vcard'&&<VCardTool t={t} onBack={closeTool} profile={profile}/>}
        {tool==='avatar'&&<AvatarOptimizer t={t} onBack={closeTool}/>}
      </main>
    </div>
  )
}
