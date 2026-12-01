import {db} from './cards'
import {validateWorkflow,type Workflow} from './workflow-schema'
const table=()=>db.table<Workflow,string>('workflowTemplates')
export async function listWorkflows(){return (await table().toArray()).map(validateWorkflow)}
export async function saveWorkflow(value:Workflow){const w=validateWorkflow(value);if(w.type!=='user')throw Error('system-template');await db.transaction('rw',table(),async()=>{if(!await table().get(w.id)&&await table().count()>=100)throw Error('template-limit');await table().put(w)})}
export async function deleteWorkflow(id:string){await table().delete(id)}
export async function saveWorkflowBatch(values:Workflow[]){
 const items=values.map(validateWorkflow);if(items.some(w=>w.type!=='user')||new Set(items.map(w=>w.id)).size!==items.length)throw Error('template-conflict')
 await db.transaction('rw',table(),async()=>{const existing=new Set(await table().toCollection().primaryKeys());if(new Set([...existing,...items.map(w=>w.id)]).size>100)throw Error('template-limit');await table().bulkPut(items)})
}
