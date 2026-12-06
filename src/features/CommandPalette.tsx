import {useEffect,useId,useMemo,useRef,useState,type KeyboardEvent as ReactKeyboardEvent} from 'react'
import {Search} from 'lucide-react'
import {buildCommandItems,filterCommands} from '../services/command-catalog'

type T=(tr:string,en:string)=>string

export function CommandPalette({t,open,allowed,onClose,onSelect}:{t:T;open:boolean;allowed:ReadonlySet<string>|Readonly<Record<string,unknown>>;onClose:()=>void;onSelect:(id:string)=>void}){
 const [query,setQuery]=useState('')
 const [active,setActive]=useState(0)
 const inputRef=useRef<HTMLInputElement>(null)
 const listRef=useRef<HTMLDivElement>(null)
 const titleId=useId()
 const listId=useId()
 const dialogRef=useRef<HTMLDialogElement>(null)
 const allowedId=(id:string)=>allowed instanceof Set?allowed.has(id):Object.hasOwn(allowed,id)
 const items=useMemo(()=>filterCommands(buildCommandItems().filter(item=>allowedId(item.id)),query),[allowed,query])
 useEffect(()=>{if(!open){setQuery('');setActive(0);return}
  const dialog=dialogRef.current
  dialog?.showModal()
  queueMicrotask(()=>inputRef.current?.focus())
  return()=>{if(dialog?.open)dialog.close()}
 },[open])
 useEffect(()=>setActive(0),[query,open])
 useEffect(()=>{
  const node=listRef.current?.querySelector<HTMLElement>('[data-active="true"]')
  node?.scrollIntoView({block:'nearest'})
 },[active,items])
 if(!open)return null
 function choose(id:string){
  if(!allowedId(id))return
  onSelect(id)
  onClose()
 }
 function onKey(e:ReactKeyboardEvent){
  if(e.key==='Escape'){e.preventDefault();onClose();return}
  if(e.key==='ArrowDown'){e.preventDefault();setActive(i=>Math.min(i+1,Math.max(items.length-1,0)));return}
  if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(i-1,0));return}
  if(e.key==='Enter'){e.preventDefault();const hit=items[active];if(hit)choose(hit.id)}
 }
 return <dialog ref={dialogRef} className="command-palette" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===dialogRef.current)onClose()}}>
  <div className="command-palette-panel" onKeyDown={onKey}>
   <h2 id={titleId} className="visually-hidden">{t('Komut paleti','Command palette')}</h2>
   <label className="command-palette-search"><Search size={18}/><input ref={inputRef} value={query} onChange={e=>setQuery(e.target.value)} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={items[active]?`${listId}-${items[active].id}`:undefined} placeholder={t('Araç, sayfa veya eylem ara','Search tools, pages or actions')} aria-label={t('Komut ara','Search commands')}/></label>
   <div className="command-palette-list" id={listId} role="listbox" aria-label={t('Sonuçlar','Results')} ref={listRef}>
    {items.length===0&&<p role="status">{t('Eşleşen komut yok.','No matching commands.')}</p>}
    {items.map((item,index)=><button key={item.id} type="button" role="option" id={`${listId}-${item.id}`} aria-selected={index===active} data-active={index===active} className={index===active?'active':''} onMouseEnter={()=>setActive(index)} onClick={()=>choose(item.id)}><span><strong>{t(item.tr,item.en)}</strong><small>{t(item.groupTr,item.groupEn)}</small></span></button>)}
   </div>
   <p className="command-palette-hint">{t('Enter ile aç · Esc kapat · ↑↓ gezin','Enter to open · Esc to close · ↑↓ to move')}</p>
  </div>
 </dialog>
}
