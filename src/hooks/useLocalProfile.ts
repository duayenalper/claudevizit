import {useEffect,useState} from 'react'
import {liveQuery} from 'dexie'
import {type PersonalCard} from '../services/my-card-contract'
import {personalCards,savePersonal} from '../services/my-card-store'

export function useLocalProfile(){
  const [profiles,setProfiles]=useState<PersonalCard[]>()
  const [error,setError]=useState(false)
  useEffect(()=>{
    const sub=liveQuery(()=>personalCards.toArray()).subscribe({
      next:rows=>{
        setProfiles(rows)
        setError(false)
      },
      error:()=>setError(true),
    })
    return()=>sub.unsubscribe()
  },[])

  const profile=profiles?.find(p=>p.isDefault)??profiles?.[0]

  async function update(next:PersonalCard){
    return savePersonal(next,!!profile)
  }

  return {profiles,profile,error,update,ready:profiles!==undefined}
}
