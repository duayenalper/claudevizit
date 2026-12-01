import 'fake-indexeddb/auto'
import {describe,it,expect} from 'vitest'
import {validateWorkflow,workflowPresets,userCopy,exportWorkflows,importWorkflows} from '../src/services/workflow-schema'
import {addWorkflowFiles,executeWorkflow,runWorkflow,needsConsent} from '../src/services/workflow-engine'
import {listWorkflows,saveWorkflow,deleteWorkflow} from '../src/services/workflow-store'
import {retryBatch} from '../src/services/batch-engine'
import {restoreFull} from '../src/services/export'
import {backupFile} from '../src/services/backup'
import {db} from '../src/services/cards'
describe('P18 workflows',()=>{
 it('validates strict version, parameters and type transitions',()=>{for(const p of workflowPresets)expect(validateWorkflow(p)).toEqual(p);expect(()=>validateWorkflow({...workflowPresets[0],version:2})).toThrow();expect(()=>validateWorkflow({...workflowPresets[0],steps:[{kind:'image',script:'anything'}]})).toThrow();expect(()=>validateWorkflow({...workflowPresets[0],input:'pdf'})).toThrow();expect(()=>validateWorkflow({...workflowPresets[0],steps:[{kind:'text',language:'eng',ocrScans:false},{kind:'clean'}]})).toThrow()})
 it('portable JSON only, rejects unknown fields and unsupported versions',()=>{const w=userCopy(workflowPresets[1]);expect(importWorkflows(exportWorkflows([w]))).toEqual([w]);expect(()=>importWorkflows(JSON.stringify({format:'claudevizit-workflows',version:2,templates:[w]}))).toThrow();expect(()=>importWorkflows(exportWorkflows([{...w,source:new File(['x'],'x.txt')} as typeof w]))).toThrow()})
 it('consent is per run and invalid inputs fail closed',async()=>{const w=workflowPresets[5];expect(needsConsent(w)).toBe(true);await expect(executeWorkflow(new File(['x'],'x.pdf'),w,new AbortController().signal,false)).rejects.toThrow('consent');await expect(executeWorkflow(new File(['x'],'x.txt'),workflowPresets[0],new AbortController().signal,true)).rejects.toThrow('format')})
 it('batch runner retains failure and cancellation, no phantom output',async()=>{const w=workflowPresets[0],rows=addWorkflowFiles([],[new File(['x'],'bad.txt')],w),c=new AbortController();const results=await runWorkflow(rows,w,c.signal,false,()=>{},()=>{});expect(results[0].status).toBe('failed');expect(results[0].output).toBeUndefined();c.abort();const r=await runWorkflow(retryBatch(results),w,c.signal,false,()=>{},()=>{});expect(r[0].status).toBe('cancelled')})
 it('persists only validated user templates, supports duplicate and delete independently',async()=>{await db.open();const w=userCopy(workflowPresets[0]);await saveWorkflow(w);await saveWorkflow({...w,name:'New name',favorite:true});expect((await listWorkflows()).find(p=>p.id===w.id)?.name).toBe('New name');const copy=userCopy(w);await saveWorkflow(copy);await deleteWorkflow(w.id);expect((await listWorkflows()).find(p=>p.id===copy.id)).toEqual(copy);await expect(saveWorkflow(workflowPresets[0])).rejects.toThrow('system-template');const originalBackup=JSON.parse(await backupFile([]).text());expect(originalBackup.workflowTemplates).toBeUndefined();await restoreFull([],[]);expect((await listWorkflows()).find(p=>p.id===copy.id)).toEqual(copy);await deleteWorkflow(copy.id)})
})
