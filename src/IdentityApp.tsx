import {lazy,Suspense,useEffect,useState} from 'react'
import {liveQuery} from 'dexie'
import {registerSW} from 'virtual:pwa-register'
import {confirmDiscard} from './services/temporary-work'
import {loadSettings,type Settings} from './i18n'
import {useLocalProfile} from './hooks/useLocalProfile'
import {TopNav} from './components/layout/TopNav'
import {BusinessCardView} from './components/card/BusinessCardView'
import {ContactDirectory} from './components/card/ContactDirectory'
import {ContactSheet} from './components/card/ContactSheet'
import {cards} from './services/cards'
import type {Card} from './services/card-contract'
import type {PersonalCard} from './services/my-card-contract'

type BottomTab='home'|'scan'|'qr'|'signature'
const CardScanner=lazy(()=>import('./components/tools/CardScanner').then(m=>({default:m.CardScanner})))
const QrGenerator=lazy(()=>import('./components/tools/QrGenerator').then(m=>({default:m.QrGenerator})))
const EmailSignature=lazy(()=>import('./components/tools/EmailSignature').then(m=>({default:m.EmailSignature})))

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
  const [editing,setEditing]=useState<Card>()
  const [archiveError,setArchiveError]=useState(false)
  const {profile,ready,update,error:profileError}=useLocalProfile()
  const t=(tr:string,en:string)=>settings.language==='tr'?tr:en

  useEffect(()=>{
    document.documentElement.lang=settings.language
    const url=new URL(location.href)
    if(url.searchParams.has('lang')&&url.searchParams.get('lang')!==settings.language){url.searchParams.set('lang',settings.language);history.replaceState(null,'',url)}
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
      next:rows=>{setArchive(rows);setArchiveError(false)},
      error:()=>setArchiveError(true),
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
    setEditing(undefined)
    syncUrl(next)
    window.scrollTo(0,0)
  }

  useEffect(()=>{
    const onPop=()=>{const next=toolFromSearch();if(next===tab)return;if(!confirmDiscard(t)){syncUrl(tab);return}setTab(next);setSelected(undefined);setEditing(undefined)}
    window.addEventListener('popstate',onPop)
    return()=>window.removeEventListener('popstate',onPop)
  },[tab,t])

  async function persist(next:PersonalCard){
    await update(next)
  }

  function onScanSaved(card:Card){
    setSelected(card)
    setEditing(undefined)
    setTab('home')
    syncUrl('home')
  }

  return (
    <div className="id-shell id-shell-docked">
      <TopNav settings={settings} onSettings={setSettings} t={t}/>
      <main className="id-main">
        {tab==='home'&&<>
          {profileError?<p role="alert">{t('Kartvizitiniz yüklenemedi. Sayfayı yenileyin.','Could not load your card. Refresh the page.')}</p>:<BusinessCardView profile={profile} ready={ready} t={t} onChange={persist} onQr={()=>go('qr')}/>}
          {archiveError&&<p role="alert">{t('Kartvizitler yüklenemedi. Sayfayı yenileyin.','Could not load cards. Refresh the page.')}</p>}
          <ContactDirectory
            cards={archive}
            t={t}
            onOpen={setSelected}
            onScan={()=>go('scan')}
          />
        </>}
        <Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p>}>
        {tab==='scan'&&<CardScanner t={t} onBack={()=>go('home')} language={settings.ocr} onSaved={onScanSaved} editing={editing}/>}
        {tab==='qr'&&<QrGenerator t={t} onBack={()=>go('home')} profile={profile}/>}
        {tab==='signature'&&<EmailSignature t={t} onBack={()=>go('home')} profile={profile}/>}
        </Suspense>
        <footer className="id-footer">{t('Veriler yalnızca bu cihazda saklanır.','Data stays on this device.')} <a href={`${import.meta.env.BASE_URL}?tool=settings&lang=${settings.language}`}>{t('Yedekleme','Backup')}</a> <a href={`${import.meta.env.BASE_URL}?tool=bridge&lang=${settings.language}`}>{t('Rehber aktar','Import contacts')}</a></footer>
      </main>
      {selected&&archive&&(
        <ContactSheet
          cards={archive}
          card={selected}
          t={t}
          onClose={()=>setSelected(undefined)}
          onSelect={setSelected}
          onEdit={card=>{go('scan');setEditing(card)}}
        />
      )}
    </div>
  )
}
