import {useEffect,useState} from 'react'
import {liveQuery} from 'dexie'
import {cards,type Card} from '../services/cards'

export function useArchiveCards(){
  const [rows,setRows]=useState<Card[]>()
  const [error,setError]=useState(false)
  useEffect(()=>{
    const sub=liveQuery(()=>cards.toArray()).subscribe({
      next:value=>{setRows(value);setError(false)},
      error:()=>setError(true),
    })
    return()=>sub.unsubscribe()
  },[])
  return {cards:rows??[],ready:rows!==undefined,error}
}
