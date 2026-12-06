import {filterArchive,groupsOf,sortArchive,type Filters} from '../services/archive-filters'
import {archiveTools,type ToolRecord} from '../services/archive-store'
import {liveQuery} from 'dexie'
import {cards,db} from '../services/cards'
import {networking,linkContact} from '../services/networking-store'
import type {NetworkRecord} from '../services/networking-contract'
import { useEffect,useMemo,useState } from 'react'
import { Archive as ArchiveIcon, ArrowDownWideNarrow, ArrowLeftRight, Building2, ChevronDown, ChevronRight, Download, LayoutGrid, List, Plus, ScanLine, Search, Star, Tags, Trash2, TriangleAlert, X } from 'lucide-react'
import { labelOf,matches,type Card } from '../services/cards'
import type { Translate } from '../i18n'

export function Archive({data,favorites,t,scan,claude,manual,detail,favorite,exportCards,deleteCards,tagCards,openArchive,openFavorites,seedSamples,network=[]}:{data:Card[];favorites:boolean;t:Translate;scan:()=>void;claude:()=>void;manual:()=>void;detail:(id:string)=>void;favorite:(card:Card)=>void;exportCards:(cards:Card[])=>void;deleteCards:(cards:Card[])=>void;tagCards:(cards:Card[])=>void;openArchive:()=>void;openFavorites?:()=>void;seedSamples?:()=>Promise<void>|void;network?:NetworkRecord[]}) {
  const [extra,setExtra]=useState<Filters>({})
  const [clock,setClock]=useState(Date.now)
  useEffect(()=>{const timer=setInterval(()=>setClock(Date.now()),60000);return()=>clearInterval(timer)},[])
  const [group,setGroup]=useState('')
  const [lists,setLists]=useState<Extract<ToolRecord,{kind:'list'}>[]>([])
  const [listName,setListName]=useState(''),[listId,setListId]=useState('')
  const [bulkValue,setBulkValue]=useState(''),[bulkAction,setBulkAction]=useState('favorite'),[notice,setNotice]=useState('')
  useEffect(()=>{const sub=liveQuery(()=>archiveTools.where('kind').equals('list').toArray()).subscribe({next:r=>setLists(r.filter((x):x is Extract<ToolRecord,{kind:'list'}>=>x.kind==='list')),error:()=>setNotice('Storage error')});return()=>sub.unsubscribe()},[])
  const [query,setQuery]=useState('')
  const [debounced,setDebounced]=useState('')
  const [company,setCompany]=useState('')
  const [tag,setTag]=useState('')
  const [sort,setSort]=useState('new')
  const [review,setReview]=useState(false)
  const [grid,setGrid]=useState(()=>{try{return localStorage.getItem('claudevizit-archive-grid')==='true'}catch{return false}})
  useEffect(()=>{try{localStorage.setItem('claudevizit-archive-grid',String(grid))}catch{/* optional preference */}},[grid])
  const [select,setSelect]=useState(false)
  const [selected,setSelected]=useState<Set<string>>(new Set())
  const [limit,setLimit]=useState(60)
  useEffect(()=>{const timer=setTimeout(()=>setDebounced(query),150);return()=>clearTimeout(timer)},[query])
  const companies=useMemo(()=>[...new Set(data.map(c=>c.company).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr')),[data])
  const tags=useMemo(()=>[...new Set(data.flatMap(c=>c.tags))].sort((a,b)=>a.localeCompare(b,'tr')),[data])
  const filtered=useMemo(()=>sortArchive(filterArchive(data.filter(c=>(!favorites||c.isFavorite)&&(!review||c.needsReview)&&(!debounced||matches(c,debounced))),{...extra,company,tag},network,new Date(clock)),sort,network),[data,favorites,review,company,tag,debounced,sort,extra,network,clock])
  const grouped=useMemo(()=>group?groupsOf(filtered,group,network):[],[filtered,group,network])
  const listCounts=useMemo(()=>new Map(lists.map(l=>[l.id,filterArchive(data,l.filters,network,new Date(clock)).length])),[lists,data,network,clock])
  const [groupChoice,setGroupChoice]=useState('')
  const shown=group?grouped.find(g=>g.key===groupChoice)?.cards??grouped[0]?.cards??[]:filtered
  function activate(filters:Filters){setExtra(Object.fromEntries(Object.entries(filters).filter(([k])=>k!=='company'&&k!=='tag')));setCompany(filters.company??'');setTag(filters.tag??'');setReview(false);setLimit(60)}
  async function bulk(){
    try{await db.transaction('rw',cards,networking,async()=>{
      const current=await cards.bulkGet(checked.map(c=>c.id));if(current.some(c=>!c))throw new Error('stale')
      for(const c of current){if(!c)continue
        if(bulkAction==='link')await linkContact(c.id,bulkValue)
        else if(bulkAction==='unlink')await networking.delete('link:'+bulkValue+':'+c.id)
        else await cards.update(c.id,{isFavorite:bulkAction==='favorite'?true:bulkAction==='unfavorite'?false:c.isFavorite,tags:bulkAction==='untag'?c.tags.filter(x=>x!==bulkValue):c.tags,updatedAt:new Date().toISOString()})
      }
    });setNotice(t('İşlem tamamlandı.','Operation completed.'))}catch{setNotice(t('İşlem başarısız.','Operation failed.'))}
  }
  const checked=shown.filter(c=>selected.has(c.id))
  const reviewCount=data.filter(c=>c.needsReview).length
  const starred=data.filter(c=>c.isFavorite).length
  const emptyArchive = !data.length && !favorites
  const emptyFavorites = favorites && !starred
  const filtersActive = !!(query || company || tag || review || Object.values(extra).some(Boolean))
  const [seeding,setSeeding]=useState(false)
  const [listMode,setListMode]=useState<'all'|'recent'|'tags'>('all')
  const smartList = favorites ? 'favorites' : listMode
  function clearFilters() {
    setQuery('')
    setDebounced('')
    setCompany('')
    setTag('')
    setReview(false)
    setExtra({})
    setGroup('')
    setGroupChoice('')
    setLimit(60)
  }
  function showAll(){clearFilters();setListMode('all');setSort('new');openArchive()}
  function showRecent(){clearFilters();setListMode('recent');setSort('new');openArchive()}
  function showTags(){clearFilters();setListMode('tags');setSort('new');openArchive();if(tags[0])setTag(tags[0])}
  function toggle(id:string){setSelected(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next})}
  async function trySamples(){
    if(!seedSamples||seeding)return
    setSeeding(true)
    try{await seedSamples();setNotice(t('Örnek kartvizitler eklendi. İstediğiniz zaman silebilirsiniz.','Sample cards added. You can delete them anytime.'))}
    catch{setNotice(t('Örnekler eklenemedi.','Could not add samples.'))}
    finally{setSeeding(false)}
  }
  return <section className="archive-flow">
    <div className="page-heading archive-heading">
      <div><h1>{favorites?t('Favoriler','Favorites'):t('Arşiv','Archive')}</h1><p>{favorites?t('Yıldızladığınız kişiler.','People you starred.'):t('Taranan ve kaydedilen kişiler — yalnızca bu cihazda.','Scanned and saved people — on this device only.')}</p></div>
      <div className="actions archive-actions">
        <button className="primary" onClick={scan}><ScanLine/>{t('Kartvizit Tara','Scan a Card')}</button>
        <button onClick={manual}><Plus/>{t('Manuel ekle','Add manually')}</button>
        <button onClick={()=>exportCards(filtersActive||favorites||group?shown:data)} disabled={!shown.length}><Download/>{t('Dışa aktar','Export')}</button>
      </div>
    </div>
    <section className="archive-section" aria-label={favorites?t('Favori arşivi','Favorites archive'):t('Kişi arşivi','People archive')}>
      <div className="archive-smart-lists" role="tablist" aria-label={t('Akıllı listeler','Smart lists')}>
        <button type="button" role="tab" aria-selected={smartList==='all'} className={smartList==='all'?'active':''} onClick={showAll}>{t('Tümü','All')}</button>
        <button type="button" role="tab" aria-selected={smartList==='favorites'} className={smartList==='favorites'?'active':''} onClick={()=>openFavorites?.()}>{t('Favoriler','Favorites')}</button>
        <button type="button" role="tab" aria-selected={smartList==='recent'} className={smartList==='recent'?'active':''} onClick={showRecent}>{t('Son tarananlar','Recently scanned')}</button>
        <button type="button" role="tab" aria-selected={smartList==='tags'} className={smartList==='tags'?'active':''} onClick={showTags} disabled={!favorites && !tags.length && !data.length}>{t('Etiketler','Tags')}</button>
      </div>
      {smartList==='tags'&&!!tags.length&&<div className="actions archive-tag-chips">{tags.slice(0,12).map(name=><button key={name} aria-pressed={tag===name} onClick={()=>setTag(tag===name?'':name)}>{name}</button>)}</div>}
      <div className="toolbar">
        <label className="search"><Search/><input type="search" aria-label={t('Kartvizit ara','Search cards')} placeholder={t('İsim, şirket veya e-posta ara...','Search names, companies or emails...')} value={query} onChange={e=>{setQuery(e.target.value);setLimit(60)}}/></label>
      </div>
      <details className="panel"><summary>{t('Gelişmiş filtreler ve akıllı listeler','Advanced filters and smart lists')}</summary><div className="toolbar archive-filter-options">        <label className="filter"><Building2/><select aria-label={t('Şirketler','Companies')} value={company} onChange={e=>{setCompany(e.target.value);setLimit(60)}}><option value="">{t('Tüm şirketler','All companies')}</option>{companies.map(c=><option key={c}>{c}</option>)}</select><ChevronDown/></label>
        <label className="filter"><Tags/><select aria-label={t('Etiketler','Tags')} value={tag} onChange={e=>{setTag(e.target.value);setLimit(60)}}><option value="">{t('Tüm etiketler','All tags')}</option>{tags.map(c=><option key={c}>{c}</option>)}</select><ChevronDown/></label>
        <label className="filter"><ArrowDownWideNarrow/><select aria-label={t('Sıralama','Sort')} value={sort} onChange={e=>{setSort(e.target.value);setLimit(60)}}><option value="new">{t('En yeni','Newest')}</option><option value="old">{t('En eski','Oldest')}</option><option value="az">A → Z</option><option value="za">Z → A</option><option value="updated">{t("Son güncellenen","Recently updated")}</option><option value="company">{t("Şirket","Company")}</option><option value="interaction">{t("Son iletişim","Last interaction")}</option><option value="follow">{t("Yaklaşan takip","Next follow-up")}</option></select><ChevronDown/></label>
</div><div className="form-grid">
      {(['city','country','created','updated','lastInteraction'] as const).map(k=><label key={k}>{({city:t('Şehir','City'),country:t('Ülke','Country'),created:t('Eklenme tarihi sonrası','Created since'),updated:t('Güncellenme tarihi sonrası','Updated since'),lastInteraction:t('Son iletişim tarihi sonrası','Last interaction since')})[k]}<input type={k==='created'||k==='updated'||k==='lastInteraction'?'date':'text'} value={extra[k]??''} onChange={e=>{setExtra(x=>({...x,[k]:e.target.value}));setLimit(60)}}/></label>)}
      {(['favorite','phone','email','review','channel'] as const).map(k=><label key={k}>{({favorite:t('Favori','Favorite'),phone:t('Telefon','Phone'),email:t('E-posta','Email'),review:t('OCR inceleme','OCR review'),channel:t('Kullanılabilir kanal','Usable channel')})[k]}<select value={extra[k]??''} onChange={e=>setExtra(x=>({...x,[k]:e.target.value}))}><option value="">{t('Tümü','All')}</option><option value="yes">{t('Var','Yes')}</option><option value="no">{t('Yok','No')}</option></select></label>)}
      <label>{t('Kaynak','Source')}<select value={extra.source??''} onChange={e=>setExtra(x=>({...x,source:e.target.value}))}><option value="">{t('Tümü','All')}</option>{['manual','scan','vcf','csv','xlsx','qr','text','picker'].map(k=><option key={k}>{k}</option>)}</select></label>
      <label>{t('Takip','Follow-up')}<select value={extra.follow??''} onChange={e=>setExtra(x=>({...x,follow:e.target.value}))}><option value="">{t('Tümü','All')}</option><option value="pending">{t('Bekleyen','Pending')}</option><option value="late">{t('Geciken','Overdue')}</option><option value="today">{t('Bugün','Today')}</option><option value="upcoming">{t('Yaklaşan','Upcoming')}</option></select></label>
      <label>{t('Etkinlik','Event')}<select value={extra.event??''} onChange={e=>setExtra(x=>({...x,event:e.target.value}))}><option value="">{t('Tümü','All')}</option>{network.filter(r=>r.kind==='event').map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label></div>
      <div className="actions"><button onClick={clearFilters}>{t('Filtreleri temizle','Clear filters')}</button>{[{name:t('Bu ay eklenen','Added this month'),f:{month:'yes'}},{name:t('İnceleme bekleyen','Awaiting review'),f:{review:'yes'}},{name:t('E-posta eksik','Missing email'),f:{email:'no'}},{name:t('Telefon eksik','Missing phone'),f:{phone:'no'}},{name:t('İletişim eksik','Missing contact channel'),f:{channel:'no'}},{name:t('Gecikmiş takip','Overdue follow-up'),f:{follow:'late'}},{name:t('Bekleyen takip','Pending follow-up'),f:{follow:'pending'}},{name:t('Uygulamada iletişim kaydı yok','No recorded interaction'),f:{interaction:'none'}}].map(l=><button key={l.name} onClick={()=>activate(Object.fromEntries(Object.entries(l.f).filter(([,v])=>v!==undefined)) as Filters)}>{l.name}</button>)}</div>
      <label>{t('Akıllı liste adı','Smart list name')}<input maxLength={200} value={listName} onChange={e=>setListName(e.target.value)}/></label><button disabled={!listName.trim()} onClick={()=>{void archiveTools.put({id:listId||crypto.randomUUID(),kind:'list',name:listName.trim(),filters:{...extra,company,tag,...(review?{review:'yes'}:{})},favorite:lists.find(l=>l.id===listId)?.favorite??false}).then(()=>{setListName('');setListId('')}).catch(()=>setNotice(t('Kaydedilemedi','Could not save'))) }}>{t('Listeyi kaydet','Save list')}</button>
      {lists.map(l=><div key={l.id} className="actions"><button onClick={()=>activate(l.filters)}>{l.favorite?'★ ':''}{l.name} ({listCounts.get(l.id)??0})</button><button onClick={()=>{activate(l.filters);setListName(l.name);setListId(l.id)}}>{t('Düzenle','Edit')}</button><button aria-pressed={l.favorite} aria-label={t('Liste favorisi','Favorite list')+' '+l.name} onClick={()=>void archiveTools.put({...l,favorite:!l.favorite}).catch(()=>setNotice(t('Kaydedilemedi','Could not save')))}>★</button><button onClick={()=>void archiveTools.delete(l.id).catch(()=>setNotice(t('Silinemedi','Could not delete')))}>{t('Listeyi sil','Delete list')}</button></div>)}      <div className="actions"><label>{t('Gruplama','Group by')}<select value={group} onChange={e=>{setGroup(e.target.value);setGroupChoice('');setLimit(60)}}><option value="">{t('Tüm kişiler','All contacts')}</option>{[['company',t('Şirket','Company')],['city',t('Şehir','City')],['country',t('Ülke','Country')],['tag',t('Etiket','Tag')],['event',t('Etkinlik','Event')]].map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>{group&&<label>{t('Grup','Group')}<select value={grouped.some(g=>g.key===groupChoice)?groupChoice:grouped[0]?.key??''} onChange={e=>{setGroupChoice(e.target.value);setLimit(60)}}><option value="">{t('Belirtilmemiş','Unspecified')}</option>{grouped.filter(g=>g.name).map(g=><option key={g.key} value={g.key}>{g.name} ({g.cards.length})</option>)}</select></label>}</div></details>

      {notice&&<p role="status">{notice}</p>}
      <div className="section-heading archive-title">
        <div className="archive-summary">
          <span className="record-count" aria-live="polite">{shown.length} {t('kartvizit','cards')}</span>
          {reviewCount>0&&!favorites&&<button className="review-filter" aria-pressed={review} onClick={()=>{setReview(!review);setLimit(60)}}><TriangleAlert/>{t('Kontrol bekleyen','Awaiting review')} <b>{reviewCount}</b></button>}
        </div>
        <div className="view-toggle" role="group" aria-label={t('Arşiv görünümü','Archive view')}><button className="icon-button" aria-pressed={!grid} aria-label={t('Liste görünümü','List view')} onClick={()=>setGrid(false)}><List/></button><button className="icon-button" aria-pressed={grid} aria-label={t('Kart görünümü','Grid view')} onClick={()=>setGrid(true)}><LayoutGrid/></button></div>
      </div>
      {Object.entries(extra).filter(([,v])=>v).map(([k,v])=><button key={k} onClick={()=>setExtra(old=>({...old,[k]:''}))}>{({city:t('Şehir','City'),country:t('Ülke','Country'),created:t('Eklenme','Created'),updated:t('Güncelleme','Updated'),lastInteraction:t('Son iletişim','Last interaction'),favorite:t('Favori','Favorite'),phone:t('Telefon','Phone'),email:t('E-posta','Email'),review:t('İnceleme','Review'),channel:t('Kanal','Channel'),source:t('Kaynak','Source'),follow:t('Takip','Follow-up'),event:t('Etkinlik','Event'),month:t('Bu ay','This month'),interaction:t('İletişim kaydı','Recorded interaction')})[k]??k}: {k==='event'?network.filter(r=>r.kind==='event').find(r=>r.id===v)?.name??v:v==='yes'?t('Var','Yes'):v==='no'?t('Yok','No'):v} <X/></button>)}
      {review&&<button onClick={()=>setReview(false)}><X/>{t('Kontrol bekleyen filtresini kaldır','Clear awaiting review filter')}</button>}
      {!!filtered.length&&<div className="actions selection"><button onClick={()=>{setSelect(!select);setSelected(new Set())}}>{select?t('Seçimi bitir','Done selecting'):t('Çoklu seçim','Select multiple')}</button>
        {select&&<button onClick={()=>setSelected(new Set(checked.length===shown.length?[]:shown.map(c=>c.id)))}>{checked.length===shown.length?t('Seçimi temizle','Clear selection'):t('Tümünü seç','Select all')}</button>}
        {select&&<button onClick={()=>setSelected(new Set(shown.slice(0,limit).map(c=>c.id)))}>{t("Görünenleri seç","Select visible")}</button>}{select&&!!checked.length&&<><span>{checked.length} {t('seçildi','selected')}</span><button onClick={()=>exportCards(checked)}><Download/>{t('Dışa aktar','Export')}</button><button onClick={()=>tagCards(checked)}><Tags/>{t('Etiketle','Tag')}</button><button className="danger" onClick={()=>deleteCards(checked)}><Trash2/>{t('Sil','Delete')}</button></>}
      </div>}
      {select&&!!checked.length&&<div className="actions"><select aria-label={t('Toplu işlem','Bulk action')} value={bulkAction} onChange={e=>setBulkAction(e.target.value)}><option value="favorite">{t('Favorilere ekle','Add to favorites')}</option><option value="unfavorite">{t('Favorilerden çıkar','Remove favorites')}</option><option value="untag">{t('Etiket kaldır','Remove tag')}</option><option value="link">{t('Etkinliğe bağla','Link event')}</option><option value="unlink">{t('Etkinlikten çıkar','Unlink event')}</option></select>{bulkAction==='untag'?<input aria-label={t('Etiket','Tag')} value={bulkValue} onChange={e=>setBulkValue(e.target.value)}/>:['link','unlink'].includes(bulkAction)&&<select aria-label={t('Etkinlik','Event')} value={bulkValue} onChange={e=>setBulkValue(e.target.value)}><option value="">—</option>{network.filter(r=>r.kind==='event').map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>}<button onClick={()=>{if(confirm(t(checked.length+' kayıt değiştirilsin mi?', 'Update '+checked.length+' selected records?')))void bulk()}}>{t('Uygula','Apply')}</button></div>}
      {shown.length?<div className={grid?'contact-grid':'contact-list'}>{shown.slice(0,limit).map(c=><article className="contact" key={c.id} data-selected={select&&selected.has(c.id)}>
        {select&&<label className="select-contact"><input aria-label={t('Seç','Select')+' '+labelOf(c)} type="checkbox" checked={selected.has(c.id)} onChange={()=>toggle(c.id)}/></label>}
        <button className="contact-main plain" onClick={()=>detail(c.id)}>
          <span className="avatar" aria-hidden="true">{labelOf(c).split(/\s+/).slice(0,2).map(x=>x[0]).join('').toLocaleUpperCase('tr')||'·'}</span>
          <span className="contact-text"><strong>{labelOf(c)||t('İsimsiz kartvizit','Unnamed card')}</strong><span>{[c.jobTitle,c.company].filter(Boolean).join(' · ')}</span><span className="contact-channel">{c.emailAddresses[0]||c.phoneNumbers[0]?.number}</span>{c.needsReview&&<span className="review-pill"><TriangleAlert/>{t('Kontrol','Review')}</span>}</span>
          <ChevronRight className="contact-chevron" aria-hidden="true"/>
        </button>
        <button className={'icon-button '+(c.isFavorite?'starred':'')} aria-label={t('Favori','Favorite')+' '+labelOf(c)} aria-pressed={c.isFavorite} onClick={()=>favorite(c)}><Star/></button>
      </article>)}</div>:<div className="empty">
        <div className="empty-art" aria-hidden="true"><i/><i/><span>{emptyFavorites?<Star/>:emptyArchive?<ArchiveIcon/>:<Search/>}</span></div>
        <h3>{emptyFavorites?t('Henüz favori yok','No favorites yet'):emptyArchive?t('Henüz kartvizit yok','No cards yet'):t('Eşleşen kartvizit bulunamadı','No matching cards')}</h3>
        <p>{emptyFavorites?t('Arşivde bir kartvizitin yanındaki yıldıza dokunarak favorilere ekleyin.','Star a card in the archive to add it here.'):emptyArchive?t('Bir kartvizitin fotoğrafını çekin, dosya seçin veya mevcut arşivinizi aktarın.','Take a photo, choose a file or import your existing archive.'):t('Arama teriminizi veya filtrelerinizi değiştirin.','Try a different search or clear your filters.')}</p>
        {emptyArchive&&<div className="actions"><button className="primary" disabled={seeding||!seedSamples} onClick={()=>void trySamples()}>{t('Örnek Kartvizitlerle Dene','Try with sample cards')}</button><button className="soft" onClick={scan}><Plus/>{t('İlk kartviziti ekle','Add your first card')}</button><button onClick={claude}><ArrowLeftRight/>{t('JSON aktarımı','JSON transfer')}</button></div>}
        {emptyFavorites&&<button className="soft" onClick={openArchive}><ArchiveIcon/>{t('Arşivi aç','Open archive')}</button>}
        {!emptyArchive&&!emptyFavorites&&filtersActive&&<button className="soft" onClick={clearFilters}><X/>{t('Aramayı ve filtreleri temizle','Clear search and filters')}</button>}
      </div>}
      {shown.length>limit&&<button onClick={()=>setLimit(limit+60)}>{t('Daha fazla göster','Show more')}</button>}
    </section>
  </section>
}
