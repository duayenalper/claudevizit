import {test,expect} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {unzipSync} from 'fflate'
test('P17 bounded sequential workloads and actual ZIP',async({page})=>{
 test.setTimeout(300000);const results=[]
 for(const [count,width,height] of [[1,320,240],[10,320,240],[25,1200,900],[50,3000,2000],[100,640,480]]){
 await page.goto('/claudevizit/?tool=batch-compress&lang=en');const bytes=Buffer.from(await page.evaluate(({width,height})=>{const c=document.createElement('canvas');c.width=width;c.height=height;const x=c.getContext('2d')!,g=x.createLinearGradient(0,0,width,height);g.addColorStop(0,'#123456');g.addColorStop(1,'#fedcba');x.fillStyle=g;x.fillRect(0,0,width,height);return c.toDataURL('image/jpeg',.95).split(',')[1]},{width,height}),'base64')
 await page.getByLabel('Choose files',{exact:true}).setInputFiles(Array.from({length:count},(_,i)=>({name:'synthetic-'+i+'.jpg',mimeType:'image/jpeg',buffer:bytes})))
 const start=performance.now();await page.getByRole('button',{name:'Start batch'}).click();await expect(page.getByRole('status').filter({hasText:count+'/'+count+' done · 0 failed'})).toBeVisible({timeout:240000});const elapsedMs=performance.now()-start
 const zipStart=performance.now(),event=page.waitForEvent('download');await page.getByRole('button',{name:'Download successful files ZIP'}).click();const archive=await readFile((await (await event).path())!);const zipMs=performance.now()-zipStart,entries=unzipSync(archive);expect(Object.keys(entries)).toHaveLength(count)
 const reportEvent=page.waitForEvent('download');await page.getByRole('button',{name:'Download report (JSON)'}).click();const report=JSON.parse(await readFile((await (await reportEvent).path())!,'utf8'));const times=report.files.map((f:{ms:number})=>f.ms).sort((a:number,b:number)=>a-b)
 results.push({count,width,height,elapsedMs,zipMs,meanMs:report.summary.ms/count,medianMs:times[Math.floor(count/2)],input:report.summary.input,output:report.summary.output,zipBytes:archive.length,done:report.summary.done})
 }
 await writeFile(process.env.P17_BATCH_OUTPUT??'batch-benchmark.json',JSON.stringify(results,null,2))
})
