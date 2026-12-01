import {cards,db,type Card} from './cards'
import {claudeExport,parseClaudeTransfer,planTransfer,transferState,type TransferDecision} from './transfer-contract'
export * from './transfer-contract'

export async function importClaudeTransfer(incoming:Card[],decisions?:ReadonlyMap<string,TransferDecision>,invalid=0,expected?:ReadonlyArray<Card>) {
  const validated=parseClaudeTransfer(claudeExport(incoming))
  return cards.db.transaction('rw',[cards,db.table('archiveTools')],async()=>{
    const current=await cards.toArray()
    const expectedStates=expected&&new Map(expected.map(c=>[c.id,transferState(c)]))
    if(expectedStates && (current.length!==expectedStates.size||current.some(c=>expectedStates.get(c.id)!==transferState(c))))throw new Error('Transfer preview is stale')
    const reserved=await db.table('archiveTools').bulkGet(validated.map(c=>'trash:'+c.id))
    if(reserved.some(Boolean))throw new Error('Transfer contains a trashed card')
    const plan=planTransfer({cards:validated,invalid},current,decisions)
    // With reviewed imports, do not write a partial batch if the preview became stale.
    if(decisions && plan.conflicts.length)throw new Error('Transfer preview is stale')
    if(plan.changes.length)await cards.bulkPut(plan.changes)
    return plan.report
  })
}
