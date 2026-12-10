// Explicit read-only UI interoperability check. Use only generated synthetic bank fixtures.
// No receiver repository writes or deployment; fresh browser context and local user data only.
import {chromium,expect} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {unzipSync,strFromU8} from 'fflate'
const directory=process.env.QUESTIONPREP_EXPORT_DIR
if(!directory)throw Error('QUESTIONPREP_EXPORT_DIR required')
const receiver=process.env.QUESTIONPREP_RECEIVER_URL||'https://pdf.duayenalper.com/'
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined})
const results=[]
try{
 for(const name of ['auto-bank.zip','manual-bank.zip']){
  const bytes=await readFile(directory+'/'+name),entries=unzipSync(bytes),manifest=JSON.parse(strFromU8(entries['manifest.json']))
  const context=await browser.newContext(),page=await context.newPage()
  try{
   await page.goto(receiver)
   const role=page.getByRole('button',{name:'Öğrenci olarak devam et'})
   await role.waitFor({state:'visible',timeout:15000});await role.click()
   await page.locator('input[accept*=".zip"]').first().setInputFiles({name,mimeType:'application/zip',buffer:bytes})
   await expect(page.getByRole('heading',{name:manifest.title,exact:true})).toBeVisible()
   await expect(page.getByText(manifest.questions.length+' soru',{exact:true})).toBeVisible()
   await page.getByLabel('Her soru tamamlanınca').check()
   await page.getByLabel('Cevap işaretleyince eminliğimi sor').uncheck()
   await page.getByRole('button',{name:'Deneme başlat'}).click()
   const q=manifest.questions[0]
   await expect(page.getByRole('radiogroup',{name:'Optik cevap'}).getByRole('radio')).toHaveCount(q.labels.length)
   for(const path of q.images){
    const data='data:image/png;base64,'+Buffer.from(entries[path]).toString('base64')
    await expect.poll(()=>page.locator('img').evaluateAll((imgs,src)=>imgs.some(i=>i.getAttribute('src')===src),data)).toBe(true)
   }
   await page.getByRole('radio',{name:q.answer,exact:true}).click()
   await page.getByRole('button',{name:'Sonraki →'}).click()
   const feedback=page.getByRole('dialog',{name:'Cevap geri bildirimi'})
   if(manifest.questions.length===1){
    await expect(page.getByText('doğru',{exact:true})).toBeVisible()
    await expect(page.getByText('doğru',{exact:true}).locator('..')).toContainText('1')
   }else{
    await expect(feedback).toContainText('Doğru cevap: '+q.answer)
    await expect(feedback.getByRole('heading',{name:'Doğru',exact:true})).toBeVisible()
    await feedback.getByRole('button',{name:'Devam et'}).click()
    const second=manifest.questions[1]
    await page.getByRole('radio',{name:second.labels.find(l=>l!==second.answer),exact:true}).click()
    await page.getByRole('button',{name:'Sonraki →'}).click()
    await expect(feedback.getByRole('heading',{name:'Yanlış',exact:true})).toBeVisible()
    await expect(feedback).toContainText('Doğru cevap: '+second.answer)
   }
   results.push({name,questions:manifest.questions.length,labels:q.labels,firstQuestionImages:q.images.length,correctFeedback:true,wrongFeedback:manifest.questions.length>1})
  }finally{await context.close()}
 }
 await writeFile(directory+'/receiver-result.json',JSON.stringify({receiver,results},null,2))
 console.log(results)
}finally{await browser.close()}
