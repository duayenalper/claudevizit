import {useLayoutEffect,useRef} from 'react'
import type {Translate} from '../i18n'

// Only in-memory flags; never store document contents or filenames.
const active=new Set<object>()
const beforeUnload=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''}
export function hasTemporaryWork(){return active.size>0}
export function useTemporaryWork(dirty:boolean){
 const token=useRef({})
 useLayoutEffect(()=>{
  const id=token.current
  if(dirty){active.add(id);window.addEventListener('beforeunload',beforeUnload)}
  return()=>{active.delete(id);if(!active.size)window.removeEventListener('beforeunload',beforeUnload)}
 },[dirty])
}
export function confirmDiscard(t:Translate){
 return !hasTemporaryWork()||window.confirm(t('Kaydedilmemiş geçici çalışma kaybolacak. Ayrılmak istiyor musunuz?','Unsaved temporary work will be lost. Do you want to leave?'))
}
