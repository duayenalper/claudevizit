import {useEffect,useMemo,useState} from 'react'
import type {Translate} from '../i18n'
import {labelOf,matches,dialablePhone,type Card} from '../services/cards'
import type {PersonalCard} from '../services/my-card-contract'
import {builtins,channels,dateOffset,emailLink,eventKinds,followGroup,followKinds,localDate,localDateTime,monthOffset,newMeta,renderTemplate,valuesFor,variableNames,whatsappLink,type EventRecord,type Follow,type Interaction,type NetworkRecord,type Template} from '../services/networking-contract'
import {eventsOf,linkContact,networking,saveNetwork} from '../services/networking-store'
import {calendarFile} from '../services/calendar'
import {deliver} from '../services/file-contract'
import {Dialog} from './Dialog'
import {useNetworkClock} from './FollowSummary'

const labels:Record<string,[string,string]>={phone:['Telefon','Phone'],whatsapp:['WhatsApp','WhatsApp'],email:['E-posta','Email'],meeting:['Toplantı','Meeting'],online:['Çevrim içi toplantı','Online meeting'],event:['Etkinlik tanışması','Event meeting'],other:['Diğer','Other'],offer:['Teklif takibi','Proposal follow-up'],document:['Belge gönderme','Send document'],fair:['Fuar','Fair'],conference:['Konferans','Conference'],networking:['Networking','Networking'],industry:['Sektörel buluşma','Industry meeting'],visit:['Ticari ziyaret','Business visit'],late:['Gecikenler','Overdue'],today:['Bugün','Today'],upcoming:['Yaklaşanlar','Upcoming'],done:['Tamamlananlar','Completed'],cancelled:['İptal edilenler','Cancelled'],active:['Aktif','Active'],completed:['Tamamlandı','Completed']}
const label=(t:Translate,x:string)=>labels[x]?t(labels[x][0],labels[x][1]):x
const textError=(t:Translate)=>t('İşlem tamamlanamadı. Alanları, tarih ve depolama durumunu kontrol edin.','Operation failed. Check fields, date and storage.')
function Composer({c,t,rows,profiles,eventId,close}:{c:Card;t:Translate;rows:NetworkRecord[];profiles:PersonalCard[];eventId?:string;close:()=>void}){
  const language=t('tr','en') as 'tr'|'en'
  const phones=c.phoneNumbers.filter(p=>p.kind!=='fax')
  const [channel,setChannel]=useState<'whatsapp'|'email'>(phones.length?'whatsapp':'email')
  const [recipient,setRecipient]=useState(phones[0]?.number??c.emailAddresses[0]??'')
  const [profile,setProfile]=useState(profiles.find(p=>p.isDefault)?.id??'')
  const [event,setEvent]=useState(eventId??'')
  const [choice,setChoice]=useState(()=>'system:'+language+':'+(phones.length?'whatsapp':'email')+':'+(eventId?'1':'0'))
  const [body,setBody]=useState('')
  const [subject,setSubject]=useState('')
  const [missing,setMissing]=useState<string[]>([])
  const [reviewed,setReviewed]=useState(false)
  const [message,setMessage]=useState('')
  const all=useMemo(()=>[...builtins(language,channel),...rows.filter((r):r is Template=>r.kind==='template'&&r.channel===channel).sort((a,b)=>Number(b.favorite)-Number(a.favorite))],[language,channel,rows])
  const met=rows.filter((r):r is Interaction=>r.kind==='interaction'&&r.cardId===c.id&&r.channel==='event').sort((a,b)=>a.at.localeCompare(b.at))[0]
  function apply(template:Template|undefined,profileId=profile,eventId=event,selectedRecipient=recipient){
    if(!template)return
    const values=valuesFor(c,profiles.find(p=>p.id===profileId),eventsOf(rows).find(e=>e.id===eventId)?.name,met?localDate(new Date(met.at)):'')
    if(channel==='whatsapp')values.telefon=selectedRecipient;else values.eposta=selectedRecipient
    const a=renderTemplate(template.body,values),b=renderTemplate(template.subject,values)
    setBody(a.text);setSubject(b.text);setMissing([...new Set([...a.missing,...(channel==='email'?b.missing:[])])]);setReviewed(false)
  }
  useEffect(()=>{apply(all.find(r=>r.id===choice)??all[0])},[]) // initial draft; each later change is explicit
  const url=channel==='whatsapp'?whatsappLink(c,recipient,body):emailLink(recipient,subject,body)
  return <Dialog title={t('Mesaj hazırla','Prepare message')} close={close}><div className="screen-flow">
    <div className="form-grid"><label>{t('Kanal','Channel')}<select value={channel} onChange={e=>{const next=e.target.value as typeof channel;setChannel(next);setRecipient(next==='whatsapp'?phones[0]?.number??'':c.emailAddresses[0]??'');setChoice('system:'+language+':'+next+':'+(eventId?'1':'0'));setBody('');setSubject('');setMissing([]);setReviewed(false)}}><option value="whatsapp">WhatsApp</option><option value="email">{t('E-posta','Email')}</option></select></label>
      <label>{t('Alıcı','Recipient')}<select value={recipient} onChange={e=>{setRecipient(e.target.value);apply(all.find(r=>r.id===choice),profile,event,e.target.value)}}><option value="">{t('Alıcı seç','Select recipient')}</option>{(channel==='whatsapp'?phones.map(p=>p.number):c.emailAddresses).map((v,i)=><option key={i}>{v}</option>)}</select></label>
      <label>{t('Kişisel kartvizit','Personal card')}<select value={profile} onChange={e=>{setProfile(e.target.value);apply(all.find(r=>r.id===choice),e.target.value)}}><option value="">{t('Kullanma','Do not use')}</option>{profiles.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></label>
      <label>{t('Etkinlik','Event')}<select value={event} onChange={e=>{setEvent(e.target.value);apply(all.find(r=>r.id===choice),profile,e.target.value)}}><option value="">{t('Yok','None')}</option>{eventsOf(rows).map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
      <label>{t('Şablon','Template')}<select value={choice} onChange={e=>{setChoice(e.target.value);apply(all.find(r=>r.id===e.target.value))}}>{all.map(r=><option key={r.id} value={r.id}>{r.favorite?'★ ':''}{r.name}</option>)}</select></label>
      <button onClick={()=>apply(all.find(r=>r.id===choice)??all[0])}>{t('Şablonu uygula','Apply template')}</button>
    </div>
    {missing.length>0&&<div className="notice"><p>{t('Eksik değişkenler:','Missing variables:')} {missing.join(', ')}</p><label className="check"><input type="checkbox" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>{t('Mesajı düzenledim veya eksik alanları kabul ediyorum.','I edited the message or accept missing fields.')}</label></div>}
    {channel==='email'&&<label>{t('Konu','Subject')}<input maxLength={300} value={subject} onChange={e=>setSubject(e.target.value)}/></label>}
    <label>{t('Mesaj önizlemesi','Message preview')}<textarea rows={8} maxLength={6000} value={body} onChange={e=>setBody(e.target.value)}/></label>
    {!url&&<p role="status">{t('Geçerli bir alıcı seçin.','Select a valid recipient.')}</p>}
    <div className="actions"><button onClick={()=>navigator.clipboard?.writeText?void navigator.clipboard.writeText((channel==='email'?subject+'\n\n':'')+body).then(()=>setMessage(t('Panoya kopyalandı.','Copied to clipboard.'))).catch(()=>setMessage(t('Metni manuel kopyalayın.','Copy manually.'))):setMessage(t('Metni manuel kopyalayın.','Copy manually.'))}>{t('Mesajı kopyala','Copy message')}</button>
      {url&&body.trim()&&!/\{\{|\}\}/.test(body+subject)&&(!missing.length||reviewed)?<a className="button primary" href={url} target={channel==='whatsapp'?'_blank':undefined} rel="noopener noreferrer">{channel==='whatsapp'?t('WhatsApp aç','Open WhatsApp'):t('E-posta aç','Open email')}</a>:<button disabled>{t('Uygulamayı aç','Open app')}</button>}<button onClick={close}>{t('İptal','Cancel')}</button></div>
    <p>{t('Uygulamayı açmak gönderim anlamına gelmez. İletişimi gerçekleştirdikten sonra geçmişe kendiniz ekleyin.','Opening an app does not send the message. Manually record the interaction after it occurs.')}</p>{message&&<p role="status">{message}</p>}
  </div></Dialog>
}
type Editable=Follow|Interaction|EventRecord|Template
function RecordForm({initial,t,close,saved,events=[],existing=false}:{existing?:boolean;initial:Editable;t:Translate;close:()=>void;saved?:(row:Editable)=>void;events?:EventRecord[]}){
  const [wasExisting]=useState(existing)
  const [draft,setDraft]=useState(initial)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const set=(patch:object)=>setDraft(old=>({...old,...patch}))
  const noteLabel=t('Kısa not','Short note')
  return <Dialog title={draft.kind==='follow'?t('Takip düzenle','Edit follow-up'):draft.kind==='interaction'?t('İletişim kaydı','Interaction record'):draft.kind==='event'?t('Etkinlik düzenle','Edit event'):t('Şablon düzenle','Edit template')} close={()=>{if(!busy)close()}}><div className="screen-flow">
    {draft.kind==='follow'&&<>
      <label>{t('Takip başlığı','Follow-up title')}<input maxLength={150} value={draft.title} onChange={e=>set({title:e.target.value})}/></label>
      <label>{t('Takip türü','Follow-up type')}<select value={draft.type} onChange={e=>set({type:e.target.value})}>{followKinds.map(k=><option key={k} value={k}>{label(t,k)}</option>)}</select></label>
      <label>{t('Takip tarihi','Follow-up date')}<input type="date" value={draft.date} onChange={e=>set({date:e.target.value})}/></label>
      <div className="actions">{[[0,t('Bugün','Today')],[1,t('Yarın','Tomorrow')],[3,t('3 gün sonra','In 3 days')],[7,t('1 hafta sonra','In 1 week')]].map(([n,name])=><button key={n} onClick={()=>set({date:dateOffset(Number(n))})}>{name}</button>)}<button onClick={()=>set({date:monthOffset()})}>{t('1 ay sonra','In 1 month')}</button></div>
      <label>{t('Saat (isteğe bağlı)','Time (optional)')}<input type="time" value={draft.time??''} onChange={e=>set({time:e.target.value||undefined})}/></label>
      <label>{noteLabel}<textarea maxLength={3000} value={draft.note} onChange={e=>set({note:e.target.value})}/></label>
      <label>{t('İlişkili etkinlik','Related event')}<select value={draft.eventId??''} onChange={e=>set({eventId:e.target.value||undefined})}><option value="">—</option>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
    </>}
    {draft.kind==='interaction'&&<>
      <label>{t('İletişim türü','Interaction type')}<select value={draft.channel} onChange={e=>set({channel:e.target.value})}>{channels.map(k=><option key={k} value={k}>{label(t,k)}</option>)}</select></label>
      <label>{t('Görüşme tarihi ve saati','Interaction date and time')}<input type="datetime-local" value={localDateTime(new Date(draft.at))} onChange={e=>{const d=new Date(e.target.value);if(Number.isFinite(d.getTime()))set({at:d.toISOString()})}}/></label>
      <label>{noteLabel}<textarea maxLength={3000} value={draft.note} onChange={e=>set({note:e.target.value})}/></label>
      <label>{t('Sonraki takip tarihi (isteğe bağlı)','Next follow-up date (optional)')}<input type="date" value={draft.nextDate??''} onChange={e=>set({nextDate:e.target.value||undefined})}/></label>
    </>}
    {draft.kind==='event'&&<>
      <label>{t('Etkinlik adı','Event name')}<input maxLength={150} value={draft.name} onChange={e=>set({name:e.target.value})}/></label>
      <label>{t('Etkinlik türü','Event type')}<select value={draft.type} onChange={e=>set({type:e.target.value})}>{eventKinds.map(k=><option key={k} value={k}>{label(t,k)}</option>)}</select></label>
      <label>{t('Başlangıç tarihi','Start date')}<input type="date" value={draft.start} onChange={e=>set({start:e.target.value})}/></label>
      <label>{t('Bitiş tarihi (isteğe bağlı)','End date (optional)')}<input type="date" value={draft.end??''} onChange={e=>set({end:e.target.value||undefined})}/></label>
      <label>{t('Konum','Location')}<input maxLength={200} value={draft.location} onChange={e=>set({location:e.target.value})}/></label>
      <label>{noteLabel}<textarea maxLength={3000} value={draft.note} onChange={e=>set({note:e.target.value})}/></label>
    </>}
    {draft.kind==='template'&&<>
      <label>{t('Şablon adı','Template name')}<input maxLength={100} value={draft.name} onChange={e=>set({name:e.target.value})}/></label>
      <label>{t('Kategori','Category')}<input maxLength={100} value={draft.category} onChange={e=>set({category:e.target.value})}/></label>
      <label>{t('Dil','Language')}<select value={draft.language} onChange={e=>set({language:e.target.value})}><option value="tr">Türkçe</option><option value="en">English</option></select></label>
      <label>{t('Kanal','Channel')}<select value={draft.channel} onChange={e=>set({channel:e.target.value})}><option value="whatsapp">WhatsApp</option><option value="email">{t('E-posta','Email')}</option></select></label>
      {draft.channel==='email'&&<label>{t('Konu','Subject')}<input maxLength={300} value={draft.subject} onChange={e=>set({subject:e.target.value})}/></label>}
      <label>{t('Mesaj içeriği','Message body')}<textarea rows={7} maxLength={6000} value={draft.body} onChange={e=>set({body:e.target.value})}/></label>
      <label>{t('Değişken ekle','Insert variable')}<select value="" onChange={e=>{if(e.target.value)set({body:draft.body+' {{'+e.target.value+'}}'})}}><option value="">{t('Seç','Select')}</option>{variableNames.map(v=><option key={v}>{v}</option>)}</select></label>
      <label className="check"><input type="checkbox" checked={draft.favorite} onChange={e=>set({favorite:e.target.checked})}/>{t('Favori','Favorite')}</label>
    </>}
    {error&&<p role="alert" className="notice">{error}</p>}
    <div className="actions"><button disabled={busy} onClick={close}>{t('İptal','Cancel')}</button><button className="primary" disabled={busy} onClick={()=>{setBusy(true);setError('');void saveNetwork(draft,wasExisting).then(r=>{saved?.(r as Editable);close()}).catch(()=>setError(textError(t))).finally(()=>setBusy(false))}}>{t('Kaydet','Save')}</button></div>
  </div></Dialog>
}
function newFollow(cardId:string,eventId?:string):Follow{return {...newMeta(),kind:'follow',cardId,title:'',type:'other',date:localDate(),note:'',status:'pending',eventId}}
function newInteraction(cardId:string,channel:Interaction['channel']='other'):Interaction{return {...newMeta(),kind:'interaction',cardId,channel,at:new Date().toISOString(),note:''}}
function FollowItem({f,c,t,now,edit,action,remove,record}:{f:Follow;c?:Card;t:Translate;now:Date;edit:()=>void;action:(patch:Partial<Follow>)=>void;remove:()=>void;record:()=>void}){
  const [message,setMessage]=useState('')
  const calendar=(share:boolean)=>{try{void deliver(calendarFile(f,c?labelOf(c):''),share).then(r=>setMessage(r==='cancelled'?t('Paylaşım iptal edildi.','Sharing cancelled.'):t('Takvim dosyası hazır. Takvime eklemeyi tamamlayın. Sonraki değişiklikler takvimi otomatik güncellemez.','Calendar file ready. Complete import in your calendar. Later edits do not update the calendar automatically.'))).catch(()=>setMessage(textError(t)))}catch{setMessage(textError(t))}}
  return <article className="network-record"><strong>{f.title}</strong><p>{c?labelOf(c)+' · '+c.company:''} · {label(t,f.type)} · {f.date} {f.time??''} · {label(t,followGroup(f,now))}</p><p className="preserve">{f.note}</p><div className="actions"><button onClick={edit}>{t('Düzenle','Edit')}</button>{f.status==='pending'&&<><button onClick={()=>action({status:'done'})}>{t('Tamamla','Complete')}</button><button onClick={()=>action({date:dateOffset(1),status:'pending'})}>{t('Yarına ertele','Postpone to tomorrow')}</button><button onClick={()=>action({status:'cancelled'})}>{t('Takibi iptal et','Cancel follow-up')}</button></>}{f.status==='done'&&<button onClick={record}>{t('İletişimi kaydet','Record interaction')}</button>}<button onClick={()=>calendar(false)}>{t('Takvime ekle (.ics)','Add to calendar (.ics)')}</button><button onClick={()=>calendar(true)}>{t('ICS paylaş','Share ICS')}</button><button className="danger" onClick={remove}>{t('Sil','Delete')}</button></div>{message&&<p role="status">{message}</p>}</article>
}
export function ContactNetworking({c,t,rows,profiles,initialAction,eventId}:{c:Card;t:Translate;rows:NetworkRecord[];profiles:PersonalCard[];initialAction?:'message'|'follow';eventId?:string}){
  const now=useNetworkClock()
  const [compose,setCompose]=useState(initialAction==='message')
  const [form,setForm]=useState<Editable|undefined>(initialAction==='follow'?newFollow(c.id,eventId):undefined)
  const [event,setEvent]=useState(eventId??(rows.find(r=>r.kind==='link'&&r.cardId===c.id) as {eventId?:string}|undefined)?.eventId??'')
  const [error,setError]=useState('')
  const [deleting,setDeleting]=useState<string>()
  const history=rows.filter((r):r is Interaction=>r.kind==='interaction'&&r.cardId===c.id).sort((a,b)=>b.at.localeCompare(a.at))
  const follows=rows.filter((r):r is Follow=>r.kind==='follow'&&r.cardId===c.id).sort((a,b)=>a.date.localeCompare(b.date))
  const links=rows.filter(r=>r.kind==='link'&&r.cardId===c.id)
  const next=follows.find(f=>f.status==='pending')
  const run=(promise:Promise<unknown>)=>{setError('');void promise.catch(()=>setError(textError(t)))}
  return <section className="panel screen-flow">
    <h2>{t('İletişim ve takip','Communication and follow-up')}</h2>
    <div className="actions"><button className="primary" onClick={()=>setCompose(true)}>{t('Mesaj hazırla','Prepare message')}</button><button onClick={()=>setForm(newInteraction(c.id))}>{t('İletişimi kaydet','Record interaction')}</button><button onClick={()=>setForm(newFollow(c.id,event||undefined))}>{t('Yeni takip oluştur','New follow-up')}</button></div>
    <p>{t('Son iletişim','Last interaction')}: {history[0]?new Date(history[0].at).toLocaleString()+' · '+label(t,history[0].channel):'—'} · {t('Sonraki takip','Next follow-up')}: {next?.date??'—'}</p>
    <h3>{t('İletişim geçmişi','Interaction history')}</h3>
    {!history.length&&<p>{t('Henüz görüşme kaydı yok.','No interactions yet.')}</p>}
    {history.map(r=><article key={r.id} className="network-record"><strong>{label(t,r.channel)} · {new Date(r.at).toLocaleString()}</strong><p className="preserve">{r.note}</p>{r.nextDate&&<button onClick={()=>setForm({...newFollow(c.id),date:r.nextDate!})}>{t('Takip oluştur','Create follow-up')} · {r.nextDate}</button>}<div className="actions"><button onClick={()=>setForm(r)}>{t('Düzenle','Edit')}</button><button onClick={()=>setDeleting(r.id)}>{t('Sil','Delete')}</button></div></article>)}
    <h3>{t('Takipler','Follow-ups')}</h3>
    {follows.map(f=><FollowItem key={f.id} f={f} t={t} now={now} edit={()=>setForm(f)} action={patch=>run(saveNetwork({...f,...patch},true))} remove={()=>setDeleting(f.id)} record={()=>setForm({...newInteraction(c.id,f.type==='phone'||f.type==='whatsapp'||f.type==='email'||f.type==='meeting'?f.type:'other'),note:f.note})}/>)}
    <h3>{t('Etkinlik ilişkileri','Event relationships')}</h3>
    <p>{links.map(l=>l.kind==='link'?eventsOf(rows).find(e=>e.id===l.eventId)?.name:'').filter(Boolean).join(' · ')||'—'}</p>
    <div className="actions"><label>{t('Etkinlik seç','Choose event')}<select value={event} onChange={e=>setEvent(e.target.value)}><option value="">—</option>{eventsOf(rows).map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label><button disabled={!event} onClick={()=>run(linkContact(c.id,event))}>{t('Etkinliğe bağla','Link to event')}</button></div>
    {error&&<p role="alert">{error}</p>}
    {compose&&<Composer c={c} t={t} rows={rows} profiles={profiles} eventId={event||eventId} close={()=>setCompose(false)}/>}
    {form&&<RecordForm existing={rows.some(r=>r.id===form.id)} events={eventsOf(rows)} initial={form} t={t} close={()=>setForm(undefined)}/>}
    {deleting&&<Dialog title={t('Kaydı sil','Delete record')} close={()=>setDeleting(undefined)}><p>{t('Bu kayıt kalıcı olarak silinecek.','This record will be permanently deleted.')}</p><button onClick={()=>{run(networking.delete(deleting));setDeleting(undefined)}}>{t('Silmeyi onayla','Confirm deletion')}</button></Dialog>}
  </section>
}
export function NetworkingHub({t,rows,cards,openContact,startScan,exportCards,initialGroup='all'}:{initialGroup?:string;t:Translate;rows:NetworkRecord[];cards:Card[];openContact:(id:string,action?:'message'|'follow',eventId?:string)=>void;startScan:(eventId:string)=>void;exportCards:(items:Card[])=>void}){
  const [tab,setTab]=useState<'follow'|'event'|'template'>('follow')
  const [form,setForm]=useState<Editable>()
  const [group,setGroup]=useState(initialGroup)
  const [followLimit,setFollowLimit]=useState(100)
  const [eventId,setEventId]=useState('')
  const [query,setQuery]=useState('')
  const [person,setPerson]=useState('')
  const [selected,setSelected]=useState<Set<string>>(new Set())
  const [language,setLanguage]=useState<'tr'|'en'>(t('tr','en') as 'tr'|'en')
  const [channel,setChannel]=useState<'whatsapp'|'email'>('whatsapp')
  const [favorites,setFavorites]=useState(false)
  const [deleting,setDeleting]=useState<string>()
  const [error,setError]=useState('')
  const now=useNetworkClock()
  const events=eventsOf(rows)
  const event=events.find(e=>e.id===eventId)??events.find(e=>e.collecting)??events[0]
  const byId=useMemo(()=>new Map(cards.map(c=>[c.id,c])),[cards])
  const eventPeople=useMemo(()=>{const ids=new Set(rows.filter(r=>r.kind==='link'&&r.eventId===event?.id).map(r=>r.kind==='link'?r.cardId:''));return cards.filter(c=>ids.has(c.id))},[cards,rows,event?.id])
  const eventFollow=rows.filter((r):r is Follow=>r.kind==='follow'&&r.eventId===event?.id)
  const follows=rows.filter((r):r is Follow=>r.kind==='follow').sort((a,b)=>(a.date+(a.time??'')).localeCompare(b.date+(b.time??'')))
  const templates=[...builtins(language,channel),...rows.filter((r):r is Template=>r.kind==='template'&&r.channel===channel&&r.language===language)].filter(r=>!favorites||r.favorite)
  const run=(promise:Promise<unknown>)=>{setError('');void promise.catch(()=>setError(textError(t)))}
  return <section className="screen-flow"><div className="page-heading"><h1>{t('Profesyonel ilişkiler','Professional networking')}</h1></div><div className="actions">{([['follow',t('Takipler','Follow-ups')],['event',t('Etkinlikler','Events')],['template',t('Şablonlar','Templates')]] as const).map(([key,name])=><button className={tab===key?'primary':''} aria-pressed={tab===key} key={key} onClick={()=>setTab(key)}>{name}</button>)}</div>
    {tab==='follow'&&<div className="panel screen-flow"><h2>{t('Takipler','Follow-ups')}</h2><p>{t('Hatırlatıcılar uygulama açıkken güncellenir. Kapalıyken bildirim garanti edilmez; ICS ile takvime aktarabilirsiniz.','Reminders update while the app is open. Notifications are not guaranteed when closed; export to your calendar with ICS.')}</p><label>{t('Takip filtresi','Follow-up filter')}<select value={group} onChange={e=>setGroup(e.target.value)}><option value="all">{t('Tümü','All')}</option>{['late','today','upcoming','done','cancelled'].map(g=><option key={g} value={g}>{label(t,g)} ({follows.filter(f=>followGroup(f,now)===g).length})</option>)}</select></label>
      {['late','today','upcoming','done','cancelled'].filter(g=>group==='all'||g===group).map(g=><section className="screen-flow" key={g}><h3>{label(t,g)}</h3>{follows.filter(f=>followGroup(f,now)===g).slice(0,followLimit).map(f=><div key={f.id} className="screen-flow"><FollowItem f={f} c={byId.get(f.cardId)} t={t} now={now} edit={()=>setForm(f)} action={patch=>run(saveNetwork({...f,...patch},true))} remove={()=>setDeleting(f.id)} record={()=>setForm(newInteraction(f.cardId))}/><div className="actions"><button onClick={()=>openContact(f.cardId)}>{t('Kişiyi görüntüle','View contact')}</button><button onClick={()=>openContact(f.cardId,'message',f.eventId)}>{t('Mesaj hazırla','Prepare message')}</button>{(()=>{const p=byId.get(f.cardId)?.phoneNumbers[0]?.number;const card=byId.get(f.cardId);const n=p?dialablePhone(p,!!card?.importSource):undefined;return n?<a className="button" href={'tel:'+n}>{t('Ara','Call')}</a>:null})()}</div></div>)}</section>)}
      {follows.length>followLimit&&<button onClick={()=>setFollowLimit(v=>v+100)}>{t('Daha fazla göster','Show more')}</button>}
      {!follows.length&&<p>{t('Kişi detayından takip oluşturabilirsiniz.','Create follow-ups from contact details.')}</p>}
    </div>}
    {tab==='event'&&<div className="panel screen-flow"><h2>{t('Etkinlikler','Events')}</h2><button className="primary" onClick={()=>setForm({...newMeta(),kind:'event',name:'',type:'fair',start:localDate(),location:'',note:'',status:'active',collecting:false})}>{t('Yeni etkinlik','New event')}</button>
      {event&&<><label>{t('Etkinlik seç','Choose event')}<select value={event.id} onChange={e=>{setEventId(e.target.value);setSelected(new Set());setQuery('')}}>{events.map(e=><option key={e.id} value={e.id}>{e.name} · {label(t,e.status)}{e.collecting?' ★':''}</option>)}</select></label>
        <p>{event.start} {event.end?'— '+event.end:''} · {event.location}</p><p className="preserve">{event.note}</p>
        <div className="actions"><button onClick={()=>setForm(event)}>{t('Etkinliği düzenle','Edit event')}</button><button onClick={()=>run(saveNetwork({...event,status:'active',collecting:true},true).then(()=>startScan(event.id)))}>{t('Etkinlik modunu başlat','Start event mode')}</button>{event.status==='active'&&<button onClick={()=>run(saveNetwork({...event,status:'completed',collecting:false},true))}>{t('Etkinliği sonlandır','Finish event')}</button>}</div>
        <p>{eventPeople.length} {t('kişi','contacts')} · {new Set(eventPeople.map(c=>c.company.trim()).filter(Boolean)).size} {t('şirket','companies')} · {eventFollow.filter(f=>f.status==='pending').length} {t('bekleyen takip','pending follow-ups')} · {eventFollow.filter(f=>f.status==='done').length} {t('tamamlanan takip','completed follow-ups')}</p>
        <label>{t('Kişi ara','Search contacts')}<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <div className="actions"><label>{t('Mevcut kişiyi bağla','Link existing contact')}<select value={person} onChange={e=>setPerson(e.target.value)}><option value="">—</option>{cards.filter(c=>c.id===person||matches(c,query)).slice(0,100).map(c=><option key={c.id} value={c.id}>{labelOf(c)}</option>)}</select></label><button disabled={!person} onClick={()=>run(linkContact(person,event.id))}>{t('Bağla','Link')}</button></div>
        <div className="actions"><button onClick={()=>setSelected(new Set(eventPeople.map(c=>c.id)))}>{t('Tümünü seç','Select all')}</button><button onClick={()=>setSelected(new Set())}>{t('Seçimi kaldır','Clear selection')}</button><button disabled={!selected.size} onClick={()=>exportCards(eventPeople.filter(c=>selected.has(c.id)))}>{t('Seçilenleri dışa aktar','Export selected')}</button></div>
        {eventPeople.filter(c=>matches(c,query)).slice(0,100).map(c=><article key={c.id} className="network-record"><label className="check"><input type="checkbox" checked={selected.has(c.id)} onChange={e=>setSelected(old=>{const copy=new Set(old);if(e.target.checked)copy.add(c.id);else copy.delete(c.id);return copy})}/>{labelOf(c)} · {c.company}</label><div className="actions"><button onClick={()=>openContact(c.id)}>{t('Kişiyi görüntüle','View contact')}</button><button onClick={()=>openContact(c.id,'message',event.id)}>{t('Fuar sonrası mesaj','Event follow-up message')}</button><button onClick={()=>openContact(c.id,'follow',event.id)}>{t('Takip oluştur','Create follow-up')}</button></div></article>)}
        {eventPeople.length>100&&<p>{t('İlk 100 eşleşme gösterilir; arama kullanın.','First 100 matches shown; use search.')}</p>}
      </>}
    </div>}
    {tab==='template'&&<div className="panel screen-flow"><h2>{t('İletişim şablonları','Message templates')}</h2><div className="form-grid"><label>{t('Dil','Language')}<select value={language} onChange={e=>setLanguage(e.target.value as typeof language)}><option value="tr">Türkçe</option><option value="en">English</option></select></label><label>{t('Kanal','Channel')}<select value={channel} onChange={e=>setChannel(e.target.value as typeof channel)}><option value="whatsapp">WhatsApp</option><option value="email">{t('E-posta','Email')}</option></select></label><label className="check"><input type="checkbox" checked={favorites} onChange={e=>setFavorites(e.target.checked)}/>{t('Yalnızca favoriler','Favorites only')}</label><button onClick={()=>setForm({...newMeta(),kind:'template',name:'',category:'',language,channel,subject:'',body:'',favorite:false})}>{t('Yeni şablon','New template')}</button></div>
      {templates.map(r=><article className="network-record" key={r.id}><strong>{r.name}</strong><p className="preserve">{r.body}</p><div className="actions"><button onClick={()=>setForm({...r,...newMeta(),name:r.name.slice(0,85)+t(' kopya',' copy'),favorite:false})}>{t('Çoğalt','Duplicate')}</button>{!r.id.startsWith('system:')&&<><button onClick={()=>setForm(r)}>{t('Düzenle','Edit')}</button><button aria-pressed={r.favorite} onClick={()=>run(saveNetwork({...r,favorite:!r.favorite},true))}>{t('Favori','Favorite')}</button><button onClick={()=>setDeleting(r.id)}>{t('Sil','Delete')}</button></>}</div></article>)}
    </div>}
    {error&&<p role="alert">{error}</p>}{form&&<RecordForm existing={rows.some(r=>r.id===form.id)} events={eventsOf(rows)} initial={form} t={t} close={()=>setForm(undefined)}/>}
    {deleting&&<Dialog title={t('Kaydı sil','Delete record')} close={()=>setDeleting(undefined)}><p>{t('Bu kayıt kalıcı olarak silinecek.','This record will be permanently deleted.')}</p><button onClick={()=>{run(networking.delete(deleting));setDeleting(undefined)}}>{t('Silmeyi onayla','Confirm deletion')}</button></Dialog>}
  </section>
}
