import {useEffect,useRef,useState} from 'react'
import {liveQuery} from 'dexie'
import {accents,newPersonal,type PersonalCard} from '../services/my-card-contract'
import {personalCards,savePersonal} from '../services/my-card-store'

const SAMPLE_KEY='claudevizit-identity-sample-v2'

function sampleProfile():PersonalCard{
  const p=newPersonal()
  p.label='Ben'
  p.isDefault=true
  p.template='minimal'
  p.accent=accents[0]
  p.showPhoto=false
  p.contact={
    firstName:'',
    lastName:'',
    fullName:'Ben',
    company:'',
    jobTitle:'',
    department:'',
    phoneNumbers:[],
    emailAddresses:[],
    websites:[],
    addresses:[],
    socialLinks:[],
    notes:'',
  }
  p.phones=[]
  p.emails=[]
  return p
}

function isLegacyAda(p:PersonalCard){
  return p.contact.fullName==='Ada Yılmaz'||p.contact.emailAddresses[0]==='ada@example.com'
}

export function useLocalProfile(){
  const [profiles,setProfiles]=useState<PersonalCard[]>()
  const [error,setError]=useState(false)
  const seeding=useRef(false)
  const migrating=useRef(false)
  const latest=useRef<PersonalCard|undefined>(undefined)

  useEffect(()=>{
    const sub=liveQuery(()=>personalCards.toArray()).subscribe({
      next:rows=>{
        setProfiles(rows)
        setError(false)
        latest.current=rows.find(p=>p.isDefault)??rows[0]
      },
      error:()=>setError(true),
    })
    return()=>sub.unsubscribe()
  },[])

  useEffect(()=>{
    if(profiles===undefined||seeding.current)return
    if(!profiles.length){
      try{if(localStorage.getItem(SAMPLE_KEY)==='skip')return}catch{/* private mode */}
      seeding.current=true
      void savePersonal(sampleProfile(),false)
        .then(()=>{try{localStorage.setItem(SAMPLE_KEY,'seeded')}catch{/* */}})
        .catch(()=>{seeding.current=false})
      return
    }
    if(migrating.current||profiles.length!==1)return
    const only=profiles[0]
    if(!isLegacyAda(only))return
    migrating.current=true
    const next=sampleProfile()
    void savePersonal({...next,id:only.id,createdAt:only.createdAt,updatedAt:only.updatedAt,isDefault:true},true)
      .then(()=>{try{localStorage.setItem(SAMPLE_KEY,'seeded')}catch{/* */}})
      .catch(()=>{migrating.current=false})
  },[profiles])

  const profile=profiles?.find(p=>p.isDefault)??profiles?.[0]

  async function update(next:PersonalCard){
    const current=latest.current??await personalCards.get(next.id)
    if(!current){
      return savePersonal({...next,isDefault:true},false)
    }
    try{
      return await savePersonal({...next,id:current.id,createdAt:current.createdAt,updatedAt:current.updatedAt,isDefault:current.isDefault},true)
    }catch{
      const again=await personalCards.get(next.id)
      if(!again)throw new Error('missing')
      return savePersonal({...next,id:again.id,createdAt:again.createdAt,updatedAt:again.updatedAt,isDefault:again.isDefault},true)
    }
  }

  return {profiles,profile,error,update,ready:profiles!==undefined}
}
