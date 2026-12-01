import {type Card} from '../../src/services/card-contract'
import {claudeExport,parseClaudeTransfer,portableCard} from '../../src/services/transfer-contract'
export {extractionDrafts,extractionPrompt} from '../../src/services/claude-extraction'
export type ClaudeImagePort = (images:ReadonlyArray<Blob>,instruction:string,signal:AbortSignal)=>Promise<string>
export type PersonalPort = {readPrivate:()=>Promise<string|null>;writePrivate:(json:string)=>Promise<void>}
export function createArchive(port?:PersonalPort){
  let data:Card[]=[]
  return {
    persistent:Boolean(port),
    async load(){
      if(port){const stored=await port.readPrivate();data=stored===null?[]:parseClaudeTransfer(stored)}
      return data.map(portableCard)
    },
    async save(next:Card[]){
      const value=claudeExport(next)
      const validated=parseClaudeTransfer(value)
      if(port){
        await port.writePrivate(value)
        const check=await port.readPrivate()
        if(check===null || claudeExport(parseClaudeTransfer(check))!==value)throw new Error('Personal write could not be verified')
      }
      data=validated
      return data.map(portableCard)
    },
  }
}
