import {useEffect,useState} from 'react'
import {registerSW} from 'virtual:pwa-register'
import {loadSettings,type Settings} from './i18n'
import {useLocalProfile} from './hooks/useLocalProfile'
import {TopNav} from './components/layout/TopNav'
import {BusinessCardView} from './components/card/BusinessCardView'
import {ToolsGrid,type ToolId} from './components/tools/ToolsGrid'
import {CardScanner} from './components/tools/CardScanner'
import {QrGenerator} from './components/tools/QrGenerator'
import {EmailSignature} from './components/tools/EmailSignature'
import type {PersonalCard} from './services/my-card-contract'

/** Primary identity shell routes. Legacy ToolCenter / studio stay on ?tool=tools|my-card for deep links & e2e. */
const identityTools=new Set(['','id-tools','card-scan','qr-tool','email-sig','vcard-tool','avatar-opt'])

function toolFromSearch():ToolId|undefined{
  const id=new URLSearchParams(location.search).get('tool')??''
  if(id==='card-scan')return 'scan'
  if(id==='qr-tool')return 'qr'
  if(id==='email-sig')return 'signature'
  return undefined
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
  const [tool,setTool]=useState<ToolId|undefined>(toolFromSearch)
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

  function syncUrl(nextTool?:ToolId){
    const url=new URL(location.href)
    if(nextTool==='scan')url.searchParams.set('tool','card-scan')
    else if(nextTool==='qr')url.searchParams.set('tool','qr-tool')
    else if(nextTool==='signature')url.searchParams.set('tool','email-sig')
    else url.searchParams.delete('tool')
    url.searchParams.delete('format')
    if(url.href!==location.href)history.pushState(null,'',url)
  }

  function openTool(id:ToolId){
    setTool(id)
    syncUrl(id)
    window.scrollTo(0,0)
  }

  function closeTool(){
    setTool(undefined)
    syncUrl()
  }

  useEffect(()=>{
    const onPop=()=>setTool(toolFromSearch())
    window.addEventListener('popstate',onPop)
    return()=>window.removeEventListener('popstate',onPop)
  },[])

  async function persist(next:PersonalCard){
    try{await update(next)}catch{/* stale retries inside hook */}
  }

  return (
    <div className="id-shell">
      <TopNav settings={settings} onSettings={setSettings} t={t}/>
      <main className="id-main">
        {!tool&&<>
          <BusinessCardView profile={profile} ready={ready} t={t} onChange={persist} onScan={()=>openTool('scan')}/>
          <ToolsGrid t={t} onOpen={openTool}/>
        </>}
        {tool==='scan'&&<CardScanner t={t} onBack={closeTool} language={settings.ocr}/>}
        {tool==='qr'&&<QrGenerator t={t} onBack={closeTool} profile={profile}/>}
        {tool==='signature'&&<EmailSignature t={t} onBack={closeTool} profile={profile}/>}
      </main>
    </div>
  )
}
