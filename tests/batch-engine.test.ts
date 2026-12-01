import {describe,it,expect} from 'vitest'
import {unzipSync} from 'fflate'
import {addBatch,defaultBatch,runBatch,retryBatch,batchSummary,batchZip,batchReport,safeName,type BatchRow} from '../src/services/batch-engine'
const file=(name='a.txt',body='test')=>new File([body],name,{type:'text/plain'})
describe('P17 batch engine',()=>{
 it('preserves distinct same-name files, retries failure and produces validated ZIP',async()=>{
 const rows=addBatch([],[file(),file(),file('bad.txt')],'batch-rename'),o=defaultBatch('batch-rename');let active=0,max=0
 const result=await runBatch(rows,o,new AbortController().signal,()=>{},async f=>{max=Math.max(max,++active);await Promise.resolve();active--;if(f.name==='bad.txt')throw Error('bad');return {file:f}})
 expect(max).toBe(1);expect(batchSummary(result).done).toBe(2);expect(result.map(r=>r.output?.name)).toEqual(['a.txt','a-2.txt',undefined]);const retry=await runBatch(retryBatch(result),o,new AbortController().signal,()=>{});expect(batchSummary(retry).done).toBe(3)
 const zipped=unzipSync(new Uint8Array(await (await batchZip(retry,new AbortController().signal)).arrayBuffer()));expect(Object.keys(zipped)).toEqual(['a.txt','a-2.txt','bad.txt']);expect(new TextDecoder().decode(zipped['a.txt'])).toBe('test');expect(JSON.parse(batchReport(retry,o)).summary.output).toBe(12)
 })
 it('discards late output and cancels remaining rows',async()=>{const c=new AbortController(),rows=addBatch([],[file(),file('b.txt')],'batch-rename');let count=0;const result=await runBatch(rows,defaultBatch('batch-rename'),c.signal,()=>{},async f=>{count++;c.abort();return {file:f}});expect(count).toBe(1);expect(result.every(r=>r.status==='cancelled'&&!r.output)).toBe(true)})
 it('rejects batch limits and sanitizes names',()=>{expect(()=>addBatch([],Array.from({length:101},()=>file()),'batch-rename')).toThrow('input-limit');expect(safeName('../a/b')).not.toContain('/');expect(safeName('...')).toBe('file')})
 it('reports incompatible file independently',async()=>{const rows=addBatch([],[file()],'batch-compress');const result=await runBatch(rows,defaultBatch('batch-compress'),new AbortController().signal,()=>{});expect(result[0].status).toBe('failed');expect(result[0].error).toBe('format')})
 it('rejects unsafe ZIP paths',async()=>{const source=file(),rows:BatchRow[]=[{id:'a',source,status:'done',output:file('../x.txt')}];await expect(batchZip(rows,new AbortController().signal)).rejects.toThrow('zip-name')})
})
