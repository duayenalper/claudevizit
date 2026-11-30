import {db} from './cards'
import {personalSchema,personalLimit,type PersonalCard} from './my-card-contract'
export const personalCards=db.table<PersonalCard,string>('personalCards')
export async function savePersonal(input:PersonalCard,expectedExists?:boolean){
  const item=personalSchema.parse({...input,updatedAt:new Date().toISOString()})
  if(!item.contact.fullName.trim()&&!item.contact.firstName.trim()&&!item.contact.lastName.trim()&&!item.contact.company.trim())throw new Error('identity')
  await db.transaction('rw',personalCards,async()=>{
    const all=await personalCards.toArray()
    const previous=all.find(c=>c.id===item.id)
    if(expectedExists!==undefined&&!!previous!==expectedExists||previous&&previous.updatedAt!==input.updatedAt)throw new Error('Stale profile')
    if(!all.some(c=>c.id===item.id)&&all.length>=personalLimit)throw new Error('limit')
    item.isDefault=item.isDefault||!all.some(c=>c.isDefault)
    if(item.isDefault)await personalCards.bulkPut(all.filter(c=>c.id!==item.id&&c.isDefault).map(c=>({...c,isDefault:false,updatedAt:item.updatedAt})))
    await personalCards.put(item)
  })
  return item
}
export async function removePersonal(id:string){
  await db.transaction('rw',personalCards,async()=>{
    const item=await personalCards.get(id)
    if(!item)return
    await personalCards.delete(id)
    if(item.isDefault){const next=(await personalCards.toArray())[0];if(next)await personalCards.put({...next,isDefault:true,updatedAt:new Date().toISOString()})}
  })
}
export function duplicatePersonal(p:PersonalCard):PersonalCard{return {...structuredClone(p),id:crypto.randomUUID(),label:p.label.slice(0,90)+' • copy',isDefault:false,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}}
