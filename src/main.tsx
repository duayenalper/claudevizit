import {confirmDiscard} from './services/temporary-work'
import {batchModes,type BatchMode} from './services/batch-modes'
import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {IdentityApp,isIdentityRoute} from './IdentityApp'
import { liveQuery } from 'dexie'
import { registerSW } from 'virtual:pwa-register'
import { Home, Archive as ArchiveIcon, ArrowLeftRight, Check, ChevronsLeft, ChevronsRight, Cloud, ContactRound, Copy, Download, HardDrive, Keyboard, Plus, ScanLine, Settings as SettingsIcon, Share2, ShieldCheck, Star, Wrench, X } from 'lucide-react'
import { OfflineStatusPill } from './features/OfflineStatusPill'
import { CommandPalette } from './features/CommandPalette'
import { QuickToolDrawer, isQuickDrawerTool, type QuickDrawerTool } from './features/QuickToolDrawer'
import { ShareBackupDialog, type ShareHubTab } from './features/ShareBackupDialog'
import {FollowSummary} from './features/FollowSummary'
import {eventsOf} from './services/networking-store'
import {IncomingContent,type Handoff} from './features/IncomingContent'
import {toFile,type IncomingItem} from './services/incoming-share'
import { ContactBridge } from './features/ContactBridge'
import {ArchiveHealth} from './features/ArchiveHealth'
import {trashContacts,restoreTrash,purgeExpired,undoPlans} from './services/archive-store'
import { Archive } from './features/Archive'
import { ClaudeScan, ClaudeTransfer } from './features/ClaudeTransfer'
import { claudeExport } from './services/claude-transfer'
import { Detail } from './features/Detail'
import { Dialog as Modal } from './features/Dialog'
import { Editor } from './features/Editor'
import { Scanner, type ScanPreview } from './features/Scanner'
import { createFullBackup } from './services/backup'
import { BackupControls,useBackup } from './features/Backup'
import { Onboarding,existingInstall,finishOnboarding } from './features/Onboarding'
import { Settings } from './features/Settings'
import { loadSettings } from './i18n'
import { cards, labelOf, newCard, type Card } from './services/cards'
import { clipboardTable, deliver, makeFile, type Format } from './services/export'
import { ocrReady, prepareOcr } from './services/ocr'
import './styles.css'

type Page='home'|'tools'|'insights'|'archive'|'scan'|'favorites'|'settings'|'bridge'|'personal'|'networking'
type Dialog={kind:'export'|'delete'|'tags';items:Card[];all?:boolean;fullBackup?:boolean}
const empty:Card[]=[]
const ToolCenter=lazy(()=>import('./features/ToolCenter').then(m=>({default:m.ToolCenter})))
const SmartCapture=lazy(()=>import('./features/SmartCapture').then(m=>({default:m.SmartCapture})))
const ContactNetworking=lazy(()=>import('./features/Networking').then(m=>({default:m.ContactNetworking})))
const Insights=lazy(()=>import('./features/Insights').then(m=>({default:m.Insights})))
const DocumentTools=lazy(()=>import('./features/DocumentTools').then(m=>({default:m.DocumentTools})))
const EducationTools=lazy(()=>import('./features/EducationTools').then(m=>({default:m.EducationTools})))
const WorkflowTools=lazy(()=>import('./features/WorkflowTools').then(m=>({default:m.WorkflowTools})))
const workflowModes=['education','workflow','workflow-web','workflow-commerce','workflow-privacy','workflow-application','workflow-text','workflow-pdf-privacy']
const BatchTools=lazy(()=>import('./features/BatchTools').then(m=>({default:m.BatchTools})))
const PrivacyTools=lazy(()=>import('./features/PrivacyTools').then(m=>({default:m.PrivacyTools})))
const privacyModes=['photo-metadata','clean-photo','image-redact','pdf-redact','pdf-metadata','two-sided','signature','watermark','prepare-document'] as const
const PdfTools=lazy(()=>import('./features/PdfTools').then(m=>({default:m.PdfTools})))
const pdfModes=['pdf-create','pdf-merge','pdf-split','pdf-edit','pdf-render','pdf-text','pdf-compress'] as const
const ImageTools=lazy(()=>import('./features/ImageTools').then(m=>({default:m.ImageTools})))
const tools:Record<string,Page>={...Object.fromEntries([...pdfModes,...privacyModes,...batchModes,...workflowModes].map(x=>[x,'tools' as Page])),home:'home',tools:'tools',archive:'archive',settings:'settings',favorites:'favorites',document:'tools','text-ocr':'tools','multi-document':'tools',compress:'tools',target:'tools',resize:'tools',convert:'tools',scan:'scan',bridge:'bridge','my-card':'personal',health:'archive',insights:'insights',networking:'networking'}
const initialTool=new URLSearchParams(location.search).get('tool')??''
const NetworkingHub=lazy(()=>import('./features/Networking').then(m=>({default:m.NetworkingHub})))
const MyBusinessCard=lazy(()=>import('./features/MyBusinessCard').then(m=>({default:m.MyBusinessCard})))
function App(){
  const [handoff,setHandoff]=useState<{key:string;action:Handoff;files:File[];text?:string}>()
  const [intro,setIntro]=useState(()=>!existingInstall())
  const [forceIntro,setForceIntro]=useState(false)
  const [page,setPage]=useState<Page>(Object.hasOwn(tools,initialTool)?tools[initialTool]:'home')
  const [documentMode,setDocumentMode]=useState(['document','text-ocr','multi-document'].includes(initialTool)?initialTool:'')
  const [workflowMode,setWorkflowMode]=useState(workflowModes.includes(initialTool)?initialTool:'')
  const [batchMode,setBatchMode]=useState<BatchMode|''>(batchModes.find(x=>x===initialTool)??'')
  const [privacyMode,setPrivacyMode]=useState<typeof privacyModes[number]|''>(privacyModes.find(x=>x===initialTool)??'')
  const [pdfMode,setPdfMode]=useState<typeof pdfModes[number]|''>(pdfModes.find(x=>x===initialTool)??'')
  const [pdfImages,setPdfImages]=useState<File[]>([])
  const [imageInput,setImageInput]=useState<File>()
  const [imageMode,setImageMode]=useState<'compress'|'target'|'resize'|'convert'|''>(['compress','target','resize','convert'].includes(initialTool)?initialTool as 'compress'|'target'|'resize'|'convert':'')
  const [healthOpen,setHealthOpen]=useState(initialTool==='health')
  const [followFilter,setFollowFilter]=useState('all')
  const [method,setMethod]=useState<'device'|'claude'|'claude-scan'|'qr'|'text'|undefined>(initialTool==='scan'?'device':undefined)
  const [settings,setSettings]=useState<ReturnType<typeof loadSettings>>(()=>{const current=loadSettings(),lang=new URLSearchParams(location.search).get('lang');return Object.hasOwn(tools,initialTool)&&(lang==='en'||lang==='tr')?{...current,language:lang}:current})
  const [data,setData]=useState(empty)
  const [archiveReady,setArchiveReady]=useState(false)
  const [detail,setDetail]=useState<string>()
  const [detailAction,setDetailAction]=useState<'message'|'follow'>()
  const [detailEvent,setDetailEvent]=useState<string>()
  const [captureEvent,setCaptureEvent]=useState('')
  const [archiveEvent,setArchiveEvent]=useState('')
  const [editor,setEditor]=useState<{card:Card;scanId?:string;previews?:ScanPreview[];metricId?:string;eventId?:string}>()
  const [saved,setSaved]=useState<string[]>([])
  const [dialog,setDialog]=useState<Dialog>()
  const [tags,setTags]=useState('')
  const [shareExport,setShareExport]=useState(false)
  const [busy,setBusy]=useState(false)
  const [toast,setToast]=useState('')
  const [mergeUndo,setMergeUndo]=useState(false)
  const [deleted,setDeleted]=useState<string[]>([])
  useEffect(()=>{void purgeExpired().catch(()=>setStorageError(true))},[])
  const [storageError,setStorageError]=useState(false)
  const backupState=useBackup(data,archiveReady&&!storageError)
  const networkRows=backupState.network??[]
  const events=eventsOf(networkRows)
  const activeEvent=events.find(e=>e.collecting&&e.status==='active')
  const eventIds=archiveEvent?new Set(networkRows.filter(r=>r.kind==='link'&&r.eventId===archiveEvent).map(r=>r.kind==='link'?r.cardId:'')):undefined
  const archiveData=eventIds?data.filter(c=>eventIds.has(c.id)):data
  const [online,setOnline]=useState(navigator.onLine)
  const [ocrStatus,setOcrStatus]=useState<string|boolean>(false)
  const [paletteOpen,setPaletteOpen]=useState(false)
  const [quickDrawer,setQuickDrawer]=useState<QuickDrawerTool>()
  const [shareHub,setShareHub]=useState<ShareHubTab>()
  const [hasUpdate,setHasUpdate]=useState(false)
  const [updating,setUpdating]=useState(false)
  const [updateError,setUpdateError]=useState(false)
  const progress=useRef(false)
  const t=(tr:string,en:string)=>settings.language==='tr'?tr:en
  async function applyUpdate(){
    if(updating||!confirmDiscard(t))return
    setUpdating(true);setUpdateError(false)
    let timer:ReturnType<typeof setTimeout>|undefined
    const changed=()=>{if(timer)clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',changed);window.location.reload()}
    try{
      const registration=await navigator.serviceWorker.getRegistration()
      if(!registration?.waiting)throw new Error('No waiting worker')
      navigator.serviceWorker.addEventListener('controllerchange',changed,{once:true})
      timer=setTimeout(()=>{navigator.serviceWorker.removeEventListener('controllerchange',changed);setUpdating(false);setUpdateError(true)},15000)
      registration.waiting.postMessage({type:'SKIP_WAITING'})
    }catch{if(timer)clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',changed);setUpdating(false);setUpdateError(true)}
  }

  useEffect(()=>{
    const subscription=liveQuery(()=>cards.toArray()).subscribe({next:rows=>{setData(rows);setArchiveReady(true);setStorageError(false)},error:()=>setStorageError(true)})
    return()=>subscription.unsubscribe()
  },[])
  useEffect(()=>{
    const refresh=()=>void ocrReady().then(ready=>{if(!progress.current)setOcrStatus(ready)}).catch(()=>{})
    const network=()=>{setOnline(navigator.onLine);refresh()}
    registerSW({immediate:true,onNeedRefresh:()=>setHasUpdate(true),onOfflineReady:refresh})
    refresh()
    window.addEventListener('ocr-resources-ready',refresh)
    window.addEventListener('online',network)
    window.addEventListener('offline',network)
    navigator.serviceWorker?.addEventListener('controllerchange',refresh)
    return()=>{window.removeEventListener('ocr-resources-ready',refresh);window.removeEventListener('online',network);window.removeEventListener('offline',network);navigator.serviceWorker?.removeEventListener('controllerchange',refresh)}
  },[])
  useEffect(()=>{
    document.documentElement.lang=settings.language
    try{localStorage.setItem('kartvizit-settings',JSON.stringify(settings))}catch{/* Storage access may be denied. */}
  },[settings])
  useEffect(()=>{
    document.documentElement.dataset.theme=settings.theme
    for(const meta of document.querySelectorAll<HTMLMetaElement>('meta[data-appearance]')){
      const appearance=meta.dataset.appearance
      meta.media=settings.theme==='system'?`(prefers-color-scheme: ${appearance})`:appearance===settings.theme?'all':'not all'
    }
  },[settings.theme])
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>(setToast(''),setDeleted([]),setMergeUndo(false)),5500);return()=>clearTimeout(timer)},[toast])
  function dismissIntro(){finishOnboarding();setIntro(false);setForceIntro(false)}
  const acceptedUrl=useRef(location.href)
  function go(next:Page,preserveRoute=false,confirmed=false){if(!confirmed&&!confirmDiscard(t))return false;if(!preserveRoute){const url=new URL(location.href);if(next==='home')url.searchParams.delete('tool');else url.searchParams.set('tool',next==='personal'?'my-card':next);url.searchParams.delete('format');url.searchParams.delete('lang');if(url.href!==location.href)history.pushState(null,'',url)}if(next!=='tools'){setDocumentMode('');setImageMode('');setWorkflowMode('');setBatchMode('');setPrivacyMode('');setPdfImages([]);setPdfMode('');setImageInput(undefined)}setHandoff(undefined);dismissIntro();setPage(next);setEditor(undefined);setDetail(undefined);setDetailAction(undefined);setDetailEvent(undefined);if(next==='scan'){setCaptureEvent(activeEvent?.id??'');setMethod('device')};if(next!=='scan'){setSaved([]);setMethod(undefined)};window.scrollTo(0,0);acceptedUrl.current=location.href;return true}
  function openTool(id:string,historyEntry=true){
    if(!Object.hasOwn(tools,id))return
    if(!go(tools[id],true))return false;
    if(historyEntry){const url=new URL(location.href);url.searchParams.set('tool',id);url.searchParams.set('lang',settings.language);url.searchParams.delete('format');if(url.href!==location.href)history.pushState(null,'',url)}
    setDocumentMode(['document','text-ocr','multi-document'].includes(id)?id:'')
    setWorkflowMode(workflowModes.includes(id)?id:'');setBatchMode(batchModes.find(x=>x===id)??'')
    setPrivacyMode(privacyModes.find(x=>x===id)??'');setPdfMode(pdfModes.find(x=>x===id)??'')
    setImageMode(['compress','target','resize','convert'].includes(id)?id as 'compress'|'target'|'resize'|'convert':'')
    setImageInput(undefined);setPdfImages([]);if(id==='scan')setMethod('device');acceptedUrl.current=location.href;return true
  }
  const routeHandler=useRef(openTool)
  useEffect(()=>{routeHandler.current=openTool})
  useEffect(()=>{const pop=()=>{const id=new URLSearchParams(location.search).get('tool')??'home';if(!routeHandler.current(Object.hasOwn(tools,id)?id:'archive',false))history.pushState(null,'',acceptedUrl.current)};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop)},[])
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='k'||e.altKey)return
      e.preventDefault()
      setPaletteOpen(open=>!open)
    }
    window.addEventListener('keydown',onKey)
    return()=>window.removeEventListener('keydown',onKey)
  },[])
  function closeTool(){openTool('tools')}
  function openHomeTool(id:string){
    if(isQuickDrawerTool(id)){setQuickDrawer(id);return true}
    return openTool(id)
  }
  function openDrawerAdvanced(id:string){
    setQuickDrawer(undefined)
    void openTool(id)
  }
  function openDrawerContact(text:string){
    setQuickDrawer(undefined)
    if(!go('scan',false,true))return
    setMethod('text')
    setHandoff({key:crypto.randomUUID(),action:'text',files:[],text})
  }
  async function acceptIncoming(action:Handoff,items:IncomingItem[]){
    const files=items.filter(i=>i.blob).map(toFile)
    const text=action==='text'?(items[0].text??new TextDecoder('utf-8',{fatal:true}).decode(await files[0].arrayBuffer())):undefined
    if(!go(action==='bridge'||action==='contacts-vault'?'bridge':action==='json'||action==='vault'?'settings':'scan'))throw Error('Temporary work retained')
    setHandoff({key:crypto.randomUUID(),action,files,text})
    if(action==='ocr'||action==='qr'||action==='text')setMethod(action==='ocr'?'device':action)
  }
  function releaseIncoming(){setHandoff(old=>old?{...old,files:[],text:undefined}:old)}
  function showDetail(id:string){setDetailAction(undefined);setDetailEvent(undefined);setDetail(id);window.scrollTo(0,0)}
  function openNetworkContact(id:string,action?:'message'|'follow',eventId?:string){go('archive');setDetail(id);setDetailAction(action);setDetailEvent(eventId)}
  function openEditor(card:Card,scanId?:string,previews?:ScanPreview[],metricId?:string){setEditor({card,scanId,previews,metricId,eventId:page==='scan'?captureEvent||undefined:!data.some(c=>c.id===card.id)?activeEvent?.id:undefined});window.scrollTo(0,0)}
  function closeEditor(){
    setEditor(undefined)
    window.scrollTo(0,0)
    requestAnimationFrame(()=>window.scrollTo(0,0))
  }
  async function favorite(c:Card){
    try{await cards.db.transaction('rw',cards,async()=>{const current=await cards.get(c.id);if(current)await cards.update(c.id,{isFavorite:!current.isFavorite,updatedAt:new Date().toISOString()})})}
    catch{setToast(t('Favori güncellenemedi.','Could not update favorite.'))}
  }
  async function prepare(){
    if(progress.current)return
    progress.current=true
    try {
      await prepareOcr((done,total)=>setOcrStatus(done+'/'+total))
      const ready=await ocrReady();setOcrStatus(ready?true:'prepared')
      setToast(t('OCR kaynakları indirildi.','OCR resources downloaded.'))
    }catch{setOcrStatus('failed');setToast(t('OCR kaynakları indirilemedi. Bağlantınızı ve depolama alanını kontrol edin.','Could not download OCR resources. Check the connection and storage.'))}
    finally{progress.current=false}
  }
  async function operation(callback:()=>Promise<void>,close=true){
    setBusy(true)
    try{await callback();if(close)setDialog(undefined)}
    catch{setToast(t('İşlem tamamlanamadı. Cihaz izinlerini ve depolama alanını kontrol edin.','The operation failed. Check device permissions and available storage.'))}
    finally{setBusy(false)}
  }
  function exportItems(items:Card[],format:Format,share=false,fullBackup=false){void operation(async()=>{if(format==='json'&&fullBackup){if(!backupState.ready||backupState.error)throw new Error('Backup not ready');const result=await createFullBackup(share);setToast(result==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):t('Yedek oluşturuldu; cihaz dışında saklandığı doğrulanamaz.','Backup created; external storage cannot be verified.'))}else await deliver(await makeFile(items,format),share)},false)}
  const [navCollapsed,setNavCollapsed]=useState(()=>{try{return localStorage.getItem('claudevizit-nav-collapsed')==='1'}catch{return false}})
  const primaryNavigation=[{id:'home',name:t('Ana sayfa','Home'),Icon:Home},{id:'personal',name:t('Kartvizitim','My Card'),Icon:ContactRound},{id:'archive',name:t('Arşiv','Archive'),Icon:ArchiveIcon},{id:'tools',name:t('Araçlar','Tools'),Icon:Wrench}] as const
  const secondaryNavigation=[{id:'scan',name:t('Tara','Scan'),Icon:ScanLine},{id:'favorites',name:t('Favoriler','Favorites'),Icon:Star},{id:'bridge',name:t('Rehber','Contacts'),Icon:ArrowLeftRight},{id:'settings',name:t('Ayarlar','Settings'),Icon:SettingsIcon}] as const
  const activeNav=page==='scan'||page==='favorites'||page==='bridge'||page==='networking'||page==='insights'?'archive':page
  const goPrimary=(id:(typeof primaryNavigation)[number]['id'])=>{if(id==='tools')closeTool();else go(id)}
  const toggleNavCollapsed=()=>{setNavCollapsed(v=>{const next=!v;try{localStorage.setItem('claudevizit-nav-collapsed',next?'1':'0')}catch{/* private mode */}return next})}

  const current=data.find(c=>c.id===detail)
  const isArchive=page==='archive'||page==='favorites'
  const status=ocrStatus==='prepared'?t('OCR kaynakları hazır; çevrimdışı kullanım için uygulama önbelleği etkinleşmeli.','OCR resources ready; offline use requires the app cache to activate.'):ocrStatus==='failed'?t('OCR kaynakları indirilemedi. Yeniden deneyin.','OCR resource download failed. Retry.'):typeof ocrStatus==='string'?t('Kaynaklar indiriliyor','Downloading resources')+' · '+ocrStatus:ocrStatus?t('Çevrimdışı tarama hazır','Offline scanning ready'):t('Çevrimdışı tarama için OCR kaynaklarını indirin. İlk taramada gereken dosyalar internetten alınır (yaklaşık 17 MB).','Download OCR resources for offline scanning. The first scan fetches the required files online (about 17 MB).')
  const ocrState=ocrStatus===true?'ready':typeof ocrStatus==='string'&&ocrStatus!=='failed'&&ocrStatus!=='prepared'?'loading':'idle'
  const scanMethods=[
    { id:'device', Icon:ScanLine, name:t('Cihazda Tara','Scan on device'), description:t('Kamera veya galeriden kart ekleyin.','Add a card from your camera or gallery.') },
    { id:'qr', Icon:ScanLine, name:t('QR Kod Oku','Scan QR Code'), description:t('Kamera veya QR görselinden kişi oluşturun.','Capture a contact from a camera or QR image.') },
    { id:'text', Icon:Copy, name:t('Metinden Kişi Oluştur','Create Contact from Text'), description:t('Metin veya e-posta imzasını inceleyin.','Review text or an email signature.') },
    { id:'claude-scan', Icon:Cloud, name:t('Claude ile Tara','Scan with Claude'), description:t('İsteğe bağlı harici hizmet; manuel JSON inceleme.','Optional external service; manual JSON review.') },
    { id:'claude', Icon:ArrowLeftRight, name:t('JSON aktarımı','JSON transfer'), description:t('Dosyadan veya panodan kart aktarın.','Transfer cards by file or clipboard.') },
  ] as const
  const exportFormats=[
    { id:'xlsx', label:'Excel', hint:t('Biçimlendirilmiş tablo','Formatted spreadsheet') },
    { id:'csv', label:'CSV', hint:t('Diğer uygulamalar için tablo','Table for other apps') },
    { id:'vcf', label:'vCard', hint:t('Telefon rehberi','Phone contacts') },
    { id:'json', label:'JSON', hint:t('Tam cihaz yedeği','Full device backup') },
  ] as const
  const openExport=(items:Card[])=>{setShareExport(false);setDialog({kind:'export',items,fullBackup:archiveReady&&!storageError&&items===data})}
  async function runShareBackup(share:boolean){
    if(!backupState.ready||backupState.error)throw new Error('Backup not ready')
    const result=await createFullBackup(share)
    setToast(result==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):result==='shared'?t('Yedek oluşturuldu; paylaşım işlemi tamamlandı. Alıcıya ulaştığı doğrulanamaz.','Backup created; sharing completed. Receipt cannot be verified.'):t('Yedek oluşturuldu; cihaz dışında saklandığı doğrulanamaz.','Backup created; external storage cannot be verified.'))
  }
  return <div className="layout" data-editing={!!editor} data-nav={navCollapsed?'collapsed':'expanded'}>
    <a className="skip-link" href="#content">{t('İçeriğe geç','Skip to content')}</a>
    <aside className="sidebar">
      <button className="brand plain" onClick={()=>openTool('home')} aria-label="Claudevizit"><span className="brand-icon"><ContactRound/></span><span className="brand-text">Claudevizit</span></button>
      <nav aria-label={t('Ana menü','Main navigation')}>{primaryNavigation.map(({id,name,Icon})=><button key={id} className={'nav-item '+(id===activeNav?'active ':'')} onClick={()=>goPrimary(id)} aria-current={id===activeNav?'page':undefined}><Icon/><span>{name}</span></button>)}</nav>
      <button type="button" className="nav-collapse plain" aria-pressed={navCollapsed} aria-label={navCollapsed?t('Menüyü genişlet','Expand navigation'):t('Menüyü daralt','Collapse navigation')} onClick={toggleNavCollapsed}>{navCollapsed?<ChevronsRight/>:<ChevronsLeft/>}<span>{navCollapsed?t('Genişlet','Expand'):t('Daralt','Collapse')}</span></button>
      <div className="sidebar-foot"><span className="privacy-icon"><ShieldCheck/></span><strong>{t('Arşiviniz bu cihazda','Your archive is on this device')}</strong></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="breadcrumb"><ArchiveIcon/><strong>{page==='home'?t('Ana sayfa','Home'):page==='tools'?t('Araçlar','Tools'):[...primaryNavigation,...secondaryNavigation].find(n=>n.id===page)?.name??t('Çalışma alanı','Workspace')}</strong></div><button className="mobile-brand plain" onClick={()=>openTool('home')} aria-label="Claudevizit"><span className="brand-icon"><ContactRound/></span>Claudevizit</button><div className="header-actions"><button type="button" className="icon-button" aria-label={t('Komut paleti Cmd/Ctrl+K','Command palette Cmd/Ctrl+K')} onClick={()=>setPaletteOpen(true)}><Keyboard/></button><button type="button" className="icon-button" aria-label={t('Paylaş ve yedekle','Share and back up')} disabled={busy||!!shareHub} onClick={()=>setShareHub('backup')}><Share2/></button><button className="icon-button" aria-label={t('Ayarlar','Settings')} onClick={()=>go('settings')}><SettingsIcon/></button><OfflineStatusPill t={t} ocrStatus={ocrStatus} ocrState={ocrState} prepare={()=>void prepare()}/></div></header>
      <main id="content" tabIndex={-1}>
        <IncomingContent t={t} blocked={!!editor||!!dialog||busy||!!shareHub||!!quickDrawer||paletteOpen} accept={acceptIncoming}/>
        {hasUpdate&&<div className="notice">{t('Yeni sürüm hazır. Açık formları kaydettikten sonra güncelleyin.','An update is ready. Save open forms before updating.')} <button disabled={updating||!!editor||!!dialog||busy||!!shareHub||(page==='scan'||page==='tools')} onClick={()=>void applyUpdate()}>{updating?t('Güncelleniyor…','Updating…'):t('Güncelle','Update')}</button>{updateError&&<p role="alert">{t('Güncelleme doğrulanamadı. Açık işlerinizi kaydedip sayfayı yeniden açın.','Update could not be confirmed. Save open work and reopen the page.')}</p>}</div>}
        {page==='tools'&&(imageMode||documentMode||pdfMode||privacyMode||batchMode||workflowMode)&&<p className="workspace-temporary">{t('Geçici çalışma: başka bir araca geçmeden veya sayfayı yenilemeden önce çıktınızı indirin.','Temporary workspace: download results before switching tools or reloading.')}</p>}
        {storageError&&<p className="notice" role="alert">{t('Yerel arşiv açılamadı. Tarayıcının depolama izinlerini kontrol edin.','The local archive could not open. Check browser storage permissions.')}</p>}
        {page==='scan'&&<div hidden={!!editor} className="screen-flow">
          <div className="page-heading"><h1>{t('Kartvizit ekle','Add a business card')}</h1><button onClick={()=>openEditor(newCard())}><Plus/>{t('Manuel ekle','Add manually')}</button></div>
          {events.some(e=>e.status==='active')&&<label>{t('Tarama etkinliği','Scan event')}<select aria-label={t('Tarama etkinliği','Scan event')} value={captureEvent} onChange={e=>setCaptureEvent(e.target.value)}><option value="">{t('Etkinlik yok','No event')}</option>{events.filter(e=>e.status==='active').map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>}
          <details className="panel" open={method!=='device'}><summary>{t('Diğer ekleme yöntemleri','Other ways to add')}</summary><div className="scan-methods" data-chosen={!!method} role="group" aria-label={t('Ekleme yöntemi','Adding method')}>
            {scanMethods.map(({id,Icon,name,description})=><button key={id} aria-label={name} aria-describedby={`method-${id}-hint`} aria-pressed={method===id} onClick={()=>setMethod(id)}>
              <span className="method-icon"><Icon/></span><span><strong>{name}</strong><small id={`method-${id}-hint`}>{description}</small></span>
            </button>)}
          </div></details>
          {(method==='qr'||method==='text')&&<Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p>}><SmartCapture onIncomingConsumed={releaseIncoming} key={method+':'+(handoff?.key??'')} incomingFile={handoff?.action==='qr'?handoff.files[0]:undefined} incomingText={handoff?.action==='text'?handoff.text:undefined} mode={method} t={t} review={openEditor} active={!editor}/></Suspense>}
          {method==='claude-scan'&&<ClaudeScan t={t} online={online} notify={setToast} local={()=>setMethod('device')}/>}
          {method==='claude'&&<ClaudeTransfer t={t} notify={setToast} online={online}/>}
          {method&&<div hidden={method!=='device'} className="screen-flow"><div className="scan-status" data-state={ocrState}><HardDrive/><span role="status">{status}</span>{ocrStatus!==true&&<button className="plain" disabled={ocrState==='loading'} onClick={()=>void prepare()}>{t('OCR kaynaklarını indir','Download OCR resources')}</button>}</div><Scanner visible={method==='device'} onIncomingConsumed={releaseIncoming} key={handoff?.key??'scanner'} incomingFiles={handoff?.action==='ocr'&&handoff.files.length?handoff.files:undefined} t={t} settings={settings} onReview={openEditor} saved={saved}/></div>}
        </div>}
        {editor?<>{events.some(e=>e.status==='active')&&<div className="panel"><label>{t('Kaydedilecek etkinlik','Event for this card')}<select aria-label={t('Kaydedilecek etkinlik','Event for this card')} value={editor.eventId??''} onChange={e=>setEditor(old=>old?{...old,eventId:e.target.value||undefined}:old)}><option value="">{t('Etkinlik yok','No event')}</option>{events.filter(e=>e.status==='active').map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label></div>}<Editor existingCard={data.some(c=>c.id===editor.card.id)} eventId={editor.eventId} key={editor.card.id} initial={editor.card} metricId={editor.metricId} previews={editor.previews} t={t} close={closeEditor} rescan={editor.scanId?closeEditor:undefined} onSaved={(id,undoable)=>{
          if(editor.scanId){setSaved(old=>[...old,editor.scanId!]);closeEditor()}
          else if(editor.card.importSource==='qr'||editor.card.importSource==='text'){closeEditor()}
          else {go('archive');showDetail(id)}
          setMergeUndo(!!undoable);setToast(t('Kartvizit kaydedildi.','Card saved.'))
        }}/></>:
          current?<><Detail c={current} t={t} back={()=>setDetail(undefined)} edit={()=>openEditor(current)} favorite={()=>void favorite(current)} remove={()=>setDialog({kind:'delete',items:[current]})} exportCard={share=>exportItems([current],'vcf',share)}/><Suspense fallback={<p role="status">{t('İletişim yükleniyor…','Loading communication…')}</p>}><ContactNetworking key={current.id+':'+(detailAction??'')+':'+(detailEvent??'')} c={current} t={t} rows={networkRows} profiles={backupState.personal??[]} initialAction={detailAction} eventId={detailEvent}/></Suspense></>:
          isArchive?<>{page==='archive'&&<>

            {intro&&archiveReady&&(!data.length||forceIntro)&&<Onboarding t={t} close={dismissIntro} scan={()=>{go('scan');setMethod('device')}}/>}
            <div className="actions archive-secondary"><button onClick={()=>go('bridge')}>{t('Rehber','Contacts')}</button></div></>}<Archive network={networkRows} key={page+':'+archiveEvent} data={page==='archive'?archiveData:data} favorites={page==='favorites'} t={t} scan={()=>go('scan')} claude={()=>{go('scan');setMethod('claude')}} manual={()=>openEditor(newCard())} detail={showDetail} favorite={c=>void favorite(c)} exportCards={openExport} deleteCards={items=>setDialog({kind:'delete',items})} tagCards={items=>{setTags('');setDialog({kind:'tags',items})}} openArchive={()=>go('archive')} openFavorites={()=>go('favorites')} seedSamples={async()=>{const {sampleArchiveCards}=await import('./services/sample-cards');await cards.bulkPut(sampleArchiveCards());go('archive')}}/>{page==='archive'&&<><BackupControls data={data} state={backupState} t={t} compact/><details className="panel" open={healthOpen}><summary>{t('Arşiv yönetimi','Archive management')}</summary><div className="actions"><button onClick={()=>go('insights')}>{t('İstatistikler','Insights')}</button></div><ArchiveHealth initialOpen={healthOpen} network={networkRows} data={data} t={t} detail={showDetail}/><FollowSummary rows={networkRows} t={t} open={()=>go('networking')}/>{events.length>0&&<div className="panel"><label>{t('Etkinliğe göre filtrele','Filter by event')}<select aria-label={t('Etkinliğe göre filtrele','Filter by event')} value={archiveEvent} onChange={e=>setArchiveEvent(e.target.value)}><option value="">{t('Tüm kişiler','All contacts')}</option>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label></div>}</details></>}</>:
          page==='insights'?<Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p>}>{archiveReady&&backupState.network?<Insights data={data} network={networkRows} t={t} openHealth={()=>{setHealthOpen(true);go('archive')}} openFollow={g=>{setFollowFilter(g);go('networking')}}/>:<p role="status">{t('Yerel veriler yükleniyor…','Loading local data…')}</p>}</Suspense>:page==='networking'?<Suspense fallback={<p role="status">{t('İlişkiler yükleniyor…','Loading networking…')}</p>}><NetworkingHub initialGroup={followFilter} t={t} rows={networkRows} cards={data} openContact={openNetworkContact} startScan={eventId=>{go('scan');setCaptureEvent(eventId);setMethod('device')}} exportCards={openExport}/></Suspense>:page==='personal'?<Suspense fallback={<p role="status">{t('Kartvizitim yükleniyor…','Loading My Card…')}</p>}><MyBusinessCard t={t} profiles={backupState.personal} archive={data}/></Suspense>:page==='bridge'?<ContactBridge onIncomingConsumed={releaseIncoming} key={handoff?.key??'bridge'} incomingFile={handoff?.action==='bridge'?handoff.files[0]:undefined} incomingVault={handoff?.action==='contacts-vault'?handoff.files[0]:undefined} t={t} archive={data}/>:page==='home'?<Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p>}><ToolCenter t={t} open={openHomeTool} ocrStatus={status} ocrLoading={ocrState==="loading"} prepareOcr={()=>void prepare()} onCommand={()=>setPaletteOpen(true)} home/></Suspense>:page==='tools'?<Suspense fallback={<p role="status">{t('Yükleniyor…','Loading…')}</p> }>{workflowMode==='education'?<EducationTools t={t} onBack={closeTool}/>:workflowMode?<WorkflowTools t={t} initial={workflowMode} onBack={closeTool}/>:batchMode?<BatchTools mode={batchMode} t={t} initialFile={imageInput} onBack={closeTool}/>:privacyMode?<PrivacyTools mode={privacyMode} t={t} onBack={closeTool} onImage={file=>{setImageInput(file);setPrivacyMode('');setImageMode('compress')}} onPdf={file=>{setPdfImages([file]);setPdfMode('pdf-create');setPrivacyMode('')}}/>:pdfMode?<PdfTools t={t} mode={pdfMode} initialImages={pdfImages} onImage={file=>{setImageInput(file);setPdfMode('');setPdfImages([]);setImageMode('compress')}} onBack={closeTool}/>:documentMode?<DocumentTools t={t} initial={documentMode} onBack={closeTool} onContact={text=>{go('scan',false,true);setMethod('text');setHandoff({key:crypto.randomUUID(),action:'text',files:[],text})}}/>:imageMode?<><button className="back-to-tools" onClick={closeTool}>{t('Araçlara dön','Back to tools')}</button><ImageTools t={t} initialFile={imageInput} onBatch={file=>{setImageInput(file);setBatchMode('batch-compress')}} onPdf={file=>{setImageInput(undefined);setPdfImages([file]);setPdfMode('pdf-create')}} initialMime={new URLSearchParams(location.search).get('format')==='webp'?'image/webp':'image/jpeg'} initial={imageMode}/></>:<ToolCenter t={t} open={openTool} ocrStatus={status} ocrLoading={ocrState==="loading"} prepareOcr={()=>void prepare()} onCommand={()=>setPaletteOpen(true)}/>}</Suspense>:page==='settings'?<Settings onIncomingConsumed={releaseIncoming} key={handoff?.key??'settings'} incomingFile={handoff?.action==='json'?handoff.files[0]:undefined} incomingVault={handoff?.action==='vault'?handoff.files[0]:undefined} discover={p=>{if(p==='archive')setHealthOpen(true);go(p)}} showIntro={()=>{go('archive');setForceIntro(true);setIntro(true)}} backupState={backupState} data={data} t={t} value={settings} change={setSettings} prepare={()=>void prepare()} ocrStatus={status} ocrState={ocrState} onExport={()=>openExport(data)} onDelete={()=>setDialog({kind:'delete',items:data,all:true})} notify={setToast}/>:null}
      </main>
      <footer className="app-footer">
        <nav aria-label={t('Alt bilgi','Site footer')}>
          <button type="button" className="plain" onClick={()=>{go('archive');setForceIntro(true);setIntro(true)}}>{t('Kılavuz','Guide')}</button>
          <a href={import.meta.env.BASE_URL+'privacy.html'}>{t('Gizlilik','Privacy')}</a>
          <a href="https://github.com/duayenalper/claudevizit" target="_blank" rel="noopener noreferrer">{t('Kaynak Kodu','Source code')}</a>
        </nav>
        <span className="app-footer-version">v1.0.0</span>
      </footer>
    </div>
    <nav className="bottom-nav" aria-label={t('Alt menü','Bottom navigation')}>{primaryNavigation.map(({id,name,Icon})=><button key={id} className={(id===activeNav?'active ':'')} aria-current={id===activeNav?'page':undefined} onClick={()=>goPrimary(id)}><Icon/>{name}</button>)}</nav>
    <button type="button" className={'scan-fab'+(page==='scan'?' active':'')} aria-label={t('Kartvizit tara','Scan business card')} onClick={()=>{go('scan');setMethod('device')}}><ScanLine/><span>{t('Tara','Scan')}</span></button>
    <CommandPalette open={paletteOpen} t={t} allowed={tools} onClose={()=>setPaletteOpen(false)} onSelect={id=>{if(page==='home'&&isQuickDrawerTool(id))setQuickDrawer(id);else void openTool(id)}}/>
    {quickDrawer&&<QuickToolDrawer key={quickDrawer} tool={quickDrawer} t={t} onClose={()=>setQuickDrawer(undefined)} onAdvanced={openDrawerAdvanced} onContact={openDrawerContact}/>}
    {shareHub&&<ShareBackupDialog key={shareHub} t={t} tab={shareHub} personal={backupState.personal??[]} backupReady={!!backupState.ready&&!backupState.error} busy={busy} onClose={()=>setShareHub(undefined)} onBackup={runShareBackup} onOpenCard={()=>go('personal')} onStatus={setToast}/>}
    {toast&&<div className="toast" role="status"><Check/>{toast}{mergeUndo&&<button onClick={()=>void operation(async()=>{await undoPlans();setMergeUndo(false);setDetail(undefined);setToast(t('Birleştirme geri alındı.','Merge undone.'))},false)}>{t('Geri Al','Undo')}</button>}{!!deleted.length&&<button onClick={()=>void operation(async()=>{await restoreTrash(deleted);setDeleted([]);setToast(t('Geri yüklendi.','Restored.'))},false)}>{t('Geri Al','Undo')}</button>}<button className="icon-button" aria-label={t('Bildirimi kapat','Dismiss notification')} onClick={()=>setToast('')}><X/></button></div>}
    {dialog&&<Modal title={dialog.kind==='export'?t('Dışa aktar','Export'):dialog.kind==='tags'?t('Etiket ekle','Add tags'):t('Silme işlemini onayla','Confirm deletion')} close={()=>{if(!busy)setDialog(undefined)}}>
      {dialog.kind==='export'?<><p>{dialog.items.length} {t('kartvizit','cards')}</p><div className="export-formats">
        {exportFormats.map(({id,label,hint})=><button aria-label={label} disabled={busy} key={id} onClick={()=>exportItems(dialog.items,id,shareExport,dialog.fullBackup)}><Download/><span><strong>{label}</strong><small>{hint}</small></span></button>)}
      </div><p>{t('Claude için fotoğrafsız JSON: notlar, etiketler, görseller ve ham OCR hariç.','Photo-free JSON for Claude: excludes notes, tags, images and raw OCR.')}</p><div className="actions">
        <button disabled={busy} onClick={()=>void operation(async()=>{await navigator.clipboard.writeText(clipboardTable(dialog.items));setToast(t('Tablo panoya kopyalandı.','Table copied.'))},false)}><Copy/>{t('Tabloyu kopyala','Copy table')}</button>
        <button disabled={busy} onClick={()=>void operation(async()=>{await deliver(new File([claudeExport(dialog.items,{includeNotes:false})],'claudevizit-claude.json',{type:'application/json'}),shareExport)},false)}><Download/>{t('Fotoğrafsız JSON indir','Download photo-free JSON')}</button>
        <button disabled={busy} onClick={()=>void operation(async()=>{await navigator.clipboard.writeText(claudeExport(dialog.items,{includeNotes:false}));setToast(t('Fotoğrafsız JSON kopyalandı.','Photo-free JSON copied.'))},false)}><Copy/>{t('Fotoğrafsız JSON kopyala','Copy photo-free JSON')}</button>
      </div>{typeof navigator.canShare==='function'&&<label className="check"><input type="checkbox" checked={shareExport} onChange={e=>setShareExport(e.target.checked)}/>{t('Dosyayı paylaş','Share the file')}</label>}</>:dialog.kind==='delete'?<><p>{dialog.items.length===1&&labelOf(dialog.items[0])?<><strong>{labelOf(dialog.items[0])}</strong> {t('çöp kutusuna taşınacak. 30 gün içinde geri yüklenebilir.','will be moved to trash. Restore within 30 days.')}</>:t(`${dialog.items.length} kartvizit çöp kutusuna taşınacak. 30 gün içinde geri yüklenebilir.`,`${dialog.items.length} cards will be moved to trash. Restore within 30 days.`)}</p><p>{t('İlişkili takip, görüşme ve etkinlik bağlantıları çöp kutusunda korunur.','Related follow-ups, interactions and event links are kept in trash.')}</p><div className="actions"><button onClick={()=>setDialog(undefined)} disabled={busy}>{t('İptal','Cancel')}</button><button className="danger danger-confirm" disabled={busy} onClick={()=>void operation(async()=>{setDeleted(await trashContacts(dialog.items.map(c=>c.id)));setDetail(undefined);setToast(t('Kayıtlar silindi.','Cards deleted.'))})}>{dialog.all?t('Tümünü çöp kutusuna taşı','Move all to trash'):t('Çöp kutusuna taşı','Move to trash')}</button></div></>:<form className="screen-flow" onSubmit={e=>{e.preventDefault();void operation(async()=>{
        const added=tags.split(',').map(s=>s.trim()).filter(Boolean)
        await cards.db.transaction('rw',cards,async()=>{
          const latest=await cards.bulkGet(dialog.items.map(c=>c.id))
          await cards.bulkPut(latest.filter(c=>c!==undefined).map(c=>({...c,tags:[...new Set([...c.tags,...added])].slice(0,100),updatedAt:new Date().toISOString()})))
        })
      })}}><label>{t('Etiketler, virgülle ayırın','Tags, separated by commas')}<input maxLength={1200} value={tags} onChange={e=>setTags(e.target.value)} required/></label><button className="primary" disabled={busy} type="submit">{t('Etiketleri ekle','Add tags')}</button></form>}
    </Modal>}
  </div>
}
createRoot(document.getElementById('root')!).render(isIdentityRoute(initialTool)?<IdentityApp/>:<App/>)

