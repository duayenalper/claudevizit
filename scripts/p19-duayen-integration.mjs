// Read-only receiver acceptance against a separately built checkout.
import {chromium,expect} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {unzipSync,strFromU8,zipSync,strToU8} from 'fflate'
const dir=process.env.P19_EXPORT_DIR
if(!dir)throw Error('P19_EXPORT_DIR required')
const base='http://127.0.0.1:3000/duayenpdf-study/'
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined})
const result={}
try{
 const context=await browser.newContext(),page=await context.newPage()
 await page.goto(base);await page.locator('input[accept=".zip"]').waitFor()
 await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,{},{timeout:60000})
 async function importFile(name,buffer){const start=performance.now();await page.locator('input[accept=".zip"]').setInputFiles({name,mimeType:'application/zip',buffer});await page.getByRole('button',{name:'Deneme başlat'}).waitFor();return performance.now()-start}
 const demo=await readFile(dir+'/demo.zip'),archive=unzipSync(demo),m=JSON.parse(strFromU8(archive['manifest.json']))
 await context.setOffline(true)
 result.demoImportMs=await importFile('demo.zip',demo)
 await expect(page.getByRole('heading',{name:m.title,exact:true})).toBeVisible();await expect(page.getByText('5 soru · 5 doğrulanmış cevap')).toBeVisible()
 for(let i=0;i<m.questions.length;i++){const details=page.locator('details').filter({has:page.locator('summary',{hasText:new RegExp('^'+(i+1)+'\\. soru$')})}).first();await details.locator('summary').click();const img=await details.locator('img').first().getAttribute('src');expect(img).toBe('data:image/png;base64,'+Buffer.from(archive[m.questions[i].images[0]]).toString('base64'))}
 await page.getByLabel(/Her soru tamamlanınca/).check();const prompt=page.getByLabel(/Soru geçişinde emoji sor/);if(await prompt.isChecked())await prompt.uncheck()
 await page.getByRole('button',{name:'Deneme başlat'}).click();await expect(page.locator('.optical-title')).toContainText(String(m.questions[0].number))
 await page.getByRole('radio',{name:m.questions[0].answer,exact:true}).click();await page.getByRole('button',{name:'Sonraki →'}).click();await expect(page.getByRole('dialog')).toContainText('Doğru');await expect(page.getByRole('dialog')).toContainText('Doğru cevap: '+m.questions[0].answer)
 const next=page.getByRole('dialog').getByRole('button').last();await next.click()
 await expect(page.locator('.optical-title')).toContainText(String(m.questions[1].number));await page.getByRole('radio',{name:m.questions[1].answer==='A'?'B':'A',exact:true}).click();await page.getByRole('button',{name:'Sonraki →'}).click();await expect(page.getByRole('dialog')).toContainText('Yanlış');await expect(page.getByRole('dialog')).toContainText('Doğru cevap: '+m.questions[1].answer)
 result.offlineSolve=true;result.order=m.questions.map(q=>q.number)
 await context.close()
 const context2=await browser.newContext(),p2=await context2.newPage();await p2.goto(base);await p2.locator('input[accept=".zip"]').waitFor()
 const multi=await readFile(dir+'/multi.zip'),mm=JSON.parse(strFromU8(unzipSync(multi)['manifest.json']));let start=performance.now();await p2.locator('input[accept=".zip"]').setInputFiles({name:'multi.zip',mimeType:'application/zip',buffer:multi});await expect(p2.getByText('3 soru · 0 doğrulanmış cevap')).toBeVisible();result.multiImportMs=performance.now()-start;const mz=unzipSync(multi);for(let i=0;i<mm.questions.length;i++){const details=p2.locator('details').filter({has:p2.locator('summary',{hasText:new RegExp('^'+(i+1)+'\\. soru$')})}).first();await details.locator('summary').click();expect(await details.locator('img').first().getAttribute('src')).toBe('data:image/png;base64,'+Buffer.from(mz[mm.questions[i].images[0]]).toString('base64'))}result.multiImageMatch=true
 await p2.getByRole('button',{name:'← Ana ekran'}).click();await p2.locator('input[accept=".zip"]').setInputFiles({name:'multi.zip',mimeType:'application/zip',buffer:multi});await expect(p2.getByRole('heading',{name:mm.title,exact:true})).toBeVisible();result.repeat='opens same bank preview; no claim of permanent import deduplication'
 await p2.getByRole('button',{name:'← Ana ekran'}).click()
 for(const kind of ['version','missing-image','duplicate-id','missing-title']){const z=unzipSync(multi),manifest=JSON.parse(strFromU8(z['manifest.json']));if(kind==='version')manifest.version=2;if(kind==='missing-image')delete z[manifest.questions[0].images[0]];if(kind==='duplicate-id')manifest.questions[1].id=manifest.questions[0].id;if(kind==='missing-title')delete manifest.title;z['manifest.json']=strToU8(JSON.stringify(manifest));await p2.locator('input[accept=".zip"]').setInputFiles({name:kind+'.zip',mimeType:'application/zip',buffer:Buffer.from(zipSync(z))});await expect(p2.getByRole('alert')).toBeVisible();await p2.getByRole('button',{name:'Kapat'}).click()}
 result.invalid=['version','missing-image','duplicate-id','missing-title'];const original=await readFile(dir+'/demo-original.zip');await p2.locator('input[accept=".zip"]').setInputFiles({name:'demo-original.zip',mimeType:'application/zip',buffer:original});await expect(p2.getByText('5 soru · 5 doğrulanmış cevap')).toBeVisible();const originalManifest=JSON.parse(strFromU8(unzipSync(original)['manifest.json']));expect(originalManifest.questions.every(q=>q.answer==='A')).toBe(true);result.originalDemo=true;await context2.close()
 await writeFile(dir+'/duayen-result.json',JSON.stringify(result,null,2));console.log(result)
}finally{await browser.close()}
