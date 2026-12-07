import {useEffect,useState} from 'react'
import {registerSW} from 'virtual:pwa-register'
import {loadSettings,type Settings} from './i18n'
import {useLocalProfile} from './hooks/useLocalProfile'
import {useArchiveCards} from './hooks/useArchiveCards'
import {TopNav} from './components/layout/TopNav'
import {IdentityHub} from './components/hub/IdentityHub'
import {TransferPanel} from './components/hub/TransferPanel'
import type {HubTool} from './components/hub/hubTypes'
import {CardScanner} from './components/tools/CardScanner'
import {QrGenerator} from './components/tools/QrGenerator'
import {EmailSignature} from './components/tools/EmailSignature'
import {VCardTool} from './components/tools/VCardTool'
import {AvatarOptimizer} from './components/tools/AvatarOptimizer'
import type {PersonalCard} from './services/my-card-contract'

/** Primary identity hub routes. Legacy ToolCenter / studio stay on ?tool=tools|my-card for deep links & e2e. */
const identityTools=new Set(['','id-tools','card-scan','qr-tool','email-sig','vcard-tool','avatar-opt','id-transfer'])

function toolFromSearch():HubTool|undefined{
  const id=new URLSearchParams(location.search).get('tool')??''
  if(id==='card-scan')return 'scan'
  if(id==='qr-tool')return 'qr'
  if(id==='email-sig')return 'signature'
  if(id==='vcard-tool')return 'vcard'
  if(id==='avatar-opt')return 'avatar'
  if(id==='id-transfer')return 'transfer'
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
  const [tool,setTool]=useState<HubTool|undefined>(()=>toolFromSearch())
  const {profile,ready,update}=useLocalProfile()
  const archive=useArchiveCards()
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

  function syncUrl(nextTool?:HubTool){
    const url=new URL(location.href)
    if(nextTool==='scan')url.searchParams.set('tool','card-scan')
    else if(nextTool==='qr')url.searchParams.set('tool','qr-tool')
    else if(nextTool==='signature')url.searchParams.set('tool','email-sig')
    else if(nextTool==='vcard')url.searchParams.set('tool','vcard-tool')
    else if(nextTool==='avatar')url.searchParams.set('tool','avatar-opt')
    else if(nextTool==='transfer')url.searchParams.set('tool','id-transfer')
    else{url.searchParams.delete('tool')}
    url.searchParams.delete('format')
    if(url.href!==location.href)history.pushState(null,'',url)
  }

  function openTool(id:HubTool){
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
        {!tool&&(
          <IdentityHub
            profile={profile}
            ready={ready}
            archive={archive.cards}
            archiveReady={archive.ready}
            t={t}
            onChange={persist}
            onOpenTool={openTool}
          />
        )}
        {tool==='scan'&&<CardScanner t={t} onBack={closeTool} language={settings.ocr}/>}
        {tool==='qr'&&<QrGenerator t={t} onBack={closeTool} profile={profile}/>}
        {tool==='signature'&&<EmailSignature t={t} onBack={closeTool} profile={profile}/>}
        {tool==='vcard'&&<VCardTool t={t} onBack={closeTool} profile={profile}/>}
        {tool==='avatar'&&<AvatarOptimizer t={t} onBack={closeTool}/>}
        {tool==='transfer'&&<TransferPanel t={t} archive={archive.cards} onBack={closeTool}/>}
      </main>
    </div>
  )
}
