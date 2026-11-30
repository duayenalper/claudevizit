import {cards,cardSchema,combine,type Card} from './cards'
import {candidateIndex,type Contact} from './contact-bridge'
export type Decision={choice:'keep'|'separate'|'merge'|'replace'|'skip';target?:Card}
export async function importBridge(selected:Contact[],decisions:Record<string,Decision>){
  return cards.db.transaction('rw',cards,async()=>{
    const current=await cards.toArray()
    const byId=new Map(current.map(c=>[c.id,c]))
    const index=candidateIndex(current.map(card=>({card,source:'vcf',warnings:[]})))
    const writes=new Map<string,Card>()
    let added=0,updated=0,skipped=0
    for(const item of selected){
      const decision=decisions[item.card.id]
      if(!decision&&index(item).length){skipped++;continue}
      if(decision?.choice==='skip'||decision?.choice==='keep'){skipped++;continue}
      if(decision?.choice==='merge'||decision?.choice==='replace'){
        const target=decision.target
        if(!target||JSON.stringify(byId.get(target.id))!==JSON.stringify(target))throw new Error('archive-changed')
        const old=writes.get(target.id)??target
        const next=cardSchema.parse({...combine(old,item.card,decision.choice==='merge'),sourceType:old.sourceType,scanEngine:old.scanEngine,importSource:old.importSource,rawOcrText:old.rawOcrText,ocrConfidence:old.ocrConfidence,fieldConfidence:old.fieldConfidence,updatedAt:new Date().toISOString()})
        writes.set(target.id,next);updated++
      }else{
        const next=cardSchema.parse({...item.card,id:crypto.randomUUID()})
        writes.set(next.id,next);added++
      }
    }
    await cards.bulkPut([...writes.values()])
    return {added,updated,skipped}
  })
}
