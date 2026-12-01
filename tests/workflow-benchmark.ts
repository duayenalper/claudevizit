import {test,expect} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {unzipSync} from 'fflate'
test('P18 measured website, commerce and combined image workloads',async({page})=>{
 test.setTimeout(240000);const results:unknown[]=[]
 for(const [mode,count,width,height] of [['web',10,1200,900],['commerce',25,1200,900],['commerce',50,1600,1200]] as const){
 await page.goto('/claudevizit/?tool=workflow-'+mode+'&lang=en');const bytes=Buffer.from(await page.evaluate(({width,height})=>{const c=document.createElement('canvas');c.width=width;c.height=height;const x=c.getContext('2d')!,g=x.createLinearGradient(0,0,width,height);g.addColorStop(0,'#123456');g.addColorStop(1,'#fedcba');x.fillStyle=g;x.fillRect(0,0,width,height);return c.toDataURL('image/jpeg',.95).split(',')[1]},{width,height}),'base64')
 await page.getByLabel('Choose files',{exact:true}).setInputFiles(Array.from({length:count},(_,i)=>({name:'synthetic-'+i+'.jpg',mimeType:'image/jpeg',buffer:bytes})));const start=performance.now();await page.getByRole('button',{name:'Start workflow'}).click();await expect(page.getByRole('status').filter({hasText:count+'/'+count+' done · 0 failed'})).toBeVisible({timeout:180000});const elapsedMs=performance.now()-start
 const zipStart=performance.now(),event=page.waitForEvent('download');await page.getByRole('button',{name:'Download successful ZIP'}).click();const archive=await readFile((await (await event).path())!);const zipMs=performance.now()-zipStart;expect(Object.keys(unzipSync(archive))).toHaveLength(count)
 const ev=page.waitForEvent('download');await page.getByRole('button',{name:'JSON',exact:true}).click();const report=JSON.parse(await readFile((await(await ev).path())!,'utf8'));results.push({mode,count,width,height,elapsedMs,zipMs,summary:report.summary,steps:report.files.flatMap((f:{steps:unknown[]})=>f.steps)})
 }
 // Compare P17 directly for the identical 25-image pad/encode operation.
 await page.goto('/claudevizit/?tool=batch-resize&lang=en');const bytes=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=900;const x=c.getContext('2d')!,g=x.createLinearGradient(0,0,1200,900);g.addColorStop(0,'#123456');g.addColorStop(1,'#fedcba');x.fillStyle=g;x.fillRect(0,0,1200,900);return c.toDataURL('image/jpeg',.95).split(',')[1]}),'base64')
 await page.getByLabel('Resize',{exact:true}).selectOption('dimensions');await page.getByLabel('Fit',{exact:true}).selectOption('pad');await page.getByLabel('Width',{exact:true}).fill('1200');await page.getByLabel('Height',{exact:true}).fill('1200')
 await page.getByLabel('Choose files',{exact:true}).setInputFiles(Array.from({length:25},(_,i)=>({name:'synthetic-'+i+'.jpg',mimeType:'image/jpeg',buffer:bytes})));const start=performance.now();await page.getByRole('button',{name:'Start batch'}).click();await expect(page.getByRole('status').filter({hasText:'25/25 done · 0 failed'})).toBeVisible({timeout:120000});const elapsedMs=performance.now()-start
 const ev=page.waitForEvent('download');await page.getByRole('button',{name:'Download report (JSON)',exact:true}).click();const report=JSON.parse(await readFile((await(await ev).path())!,'utf8'));results.push({mode:'p17-pad-baseline',count:25,width:1200,height:900,elapsedMs,summary:report.summary})
 await writeFile(process.env.P18_WORKFLOW_OUTPUT??'workflow-benchmark.json',JSON.stringify(results,null,2))
})
