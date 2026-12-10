import {test,expect,type Page} from '@playwright/test'
import {readFile,writeFile} from 'node:fs/promises'
import {unzipSync,strFromU8} from 'fflate'
import {PDFDocument} from 'pdf-lib'

const root='/claudevizit/'
async function sample(page:Page){
 await page.goto(root+'questionprep/?lang=en')
 await page.getByRole('button',{name:'Use sample test'}).click()
 await expect(page.getByText(/questionprep-sample.pdf · 3 pages/)).toBeVisible()
}
async function verifySelected(page:Page){
 await page.getByRole('button',{name:'Preview crop'}).click()
 await expect(page.getByAltText('Question crop 1')).toBeVisible({timeout:90000})
 await page.getByLabel('I checked the crop and correct answer').check()
}
async function downloadBank(page:Page){
 await page.getByRole('button',{name:'Create DuayenPDF ZIP'}).click()
 await expect(page.getByText('DuayenPDF compatible bank ZIP verified.')).toBeVisible({timeout:90000})
 const pending=page.waitForEvent('download')
 await page.getByRole('button',{name:'Download ZIP'}).click()
 const bytes=await readFile((await(await pending).path())!)
 const zip=unzipSync(bytes),manifest=JSON.parse(strFromU8(zip['manifest.json']))
 return {bytes,zip,manifest}
}
test('four products fit within normal desktop and compact mobile viewports',async({page})=>{
 for(const size of [{width:1440,height:900},{width:390,height:844},{width:320,height:568}]){
  await page.setViewportSize(size);await page.goto(root+'?lang=tr')
  await expect(page.locator('.product-grid a')).toHaveCount(4)
  expect(await page.evaluate(()=>({w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,vw:innerWidth,vh:innerHeight}))).toMatchObject({w:size.width,h:size.height,vw:size.width,vh:size.height})
  for(const card of await page.locator('.product-grid a').all()){const box=await card.boundingBox();expect(box!.y+box!.height).toBeLessThanOrEqual(size.height)}
 }
})
test('automatic questions and explicit key review produce native DuayenPDF bank',async({page},info)=>{
 await sample(page)
 await page.getByRole('button',{name:'Detect entire PDF'}).click()
 await expect(page.getByText(/Question suggestions created: 3/)).toBeVisible({timeout:90000})
 await expect(page.getByText(/3 key candidates · 3 confident suggestions/)).toBeVisible()
 await expect(page.getByRole('button',{name:'Create DuayenPDF ZIP'})).toBeDisabled()
 await page.getByRole('button',{name:'Apply suggestions to missing answers'}).click()
 for(let i=1;i<=3;i++){await page.getByRole('button',{name:new RegExp('^'+i+' · Printed '+i)}).click();await verifySelected(page)}
 await expect(page.getByText(/3\/3 questions verified/)).toBeVisible()
 const {bytes,zip,manifest}=await downloadBank(page)
 expect(manifest.version).toBe(1);expect(manifest.questions.map((q:{sourceNumber:number})=>q.sourceNumber)).toEqual([1,2,3])
 expect(manifest.questions.map((q:{answer:string})=>q.answer)).toEqual(['B','C','B'])
 for(const q of manifest.questions){expect(q.labels).toEqual(['A','B','C','D']);expect([...zip[q.images[0]].subarray(0,4)]).toEqual([137,80,78,71])}
 if(process.env.QUESTIONPREP_EXPORT_DIR&&info.project.name==='desktop')await writeFile(process.env.QUESTIONPREP_EXPORT_DIR+'/auto-bank.zip',bytes)
})
test('manual rectangles, correction and additional regions export with reviewed answers',async({page},info)=>{
 await sample(page)
 await page.locator('.question-canvas-scroll').scrollIntoViewIfNeeded()
 await page.locator('.question-canvas-scroll').evaluate(el=>{el.scrollTop=0;el.scrollLeft=0})
 const rect=await page.getByAltText('PDF page').boundingBox()
 expect(rect).toBeTruthy()
 await page.mouse.move(rect!.x+rect!.width*.06,rect!.y+rect!.height*.12)
 await page.mouse.down();await page.mouse.move(rect!.x+rect!.width*.88,rect!.y+rect!.height*.28,{steps:5});await page.mouse.up()
 await expect(page.locator('.question-region.drawing')).toBeVisible()
 await page.getByText('Adjust box numerically (%)',{exact:true}).click()
 await page.getByLabel('X %',{exact:true}).fill('5')
 await page.getByLabel('Y %',{exact:true}).fill('8')
 await page.getByLabel('Width %',{exact:true}).fill('88')
 await page.getByLabel('Height %',{exact:true}).fill('24')
 await page.getByRole('button',{name:'Add question from box'}).click()
 await page.getByRole('combobox',{name:'Choices',exact:true}).selectOption('4')
 await page.getByLabel(/Manual answer key/).fill('1-B')
 await page.getByRole('button',{name:'Read manual key as suggestions'}).click()
 await page.getByRole('button',{name:'Apply suggestions to missing answers'}).click()
 await verifySelected(page)
 await page.getByLabel('Height %',{exact:true}).fill('25')
 await page.getByRole('button',{name:'Replace selected region'}).click()
 await expect(page.getByRole('button',{name:'Create DuayenPDF ZIP'})).toBeDisabled()
 await page.getByRole('button',{name:'Next page'}).click()
 await page.getByLabel('X %',{exact:true}).fill('5');await page.getByLabel('Y %',{exact:true}).fill('8')
 await page.getByLabel('Width %',{exact:true}).fill('88');await page.getByLabel('Height %',{exact:true}).fill('24')
 await page.getByRole('button',{name:'Add part to question'}).click()
 await verifySelected(page)
 const {bytes,zip,manifest}=await downloadBank(page)
 expect(manifest.questions).toHaveLength(1);expect(manifest.questions[0].images).toHaveLength(2);expect(manifest.questions[0].answer).toBe('B')
 for(const path of manifest.questions[0].images)expect([...zip[path].subarray(0,4)]).toEqual([137,80,78,71])
 if(process.env.QUESTIONPREP_EXPORT_DIR&&info.project.name==='desktop')await writeFile(process.env.QUESTIONPREP_EXPORT_DIR+'/manual-bank.zip',bytes)
})
test('image-only PDF uses OCR and still requires answer confirmation',async({page})=>{
 await page.goto(root+'questionprep/?lang=en')
 const rasters=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1200;c.height=1600;const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';ctx.font='42px Arial'
  const lines=['1. What is two plus three?','A) Four','B) Five','C) Six','D) Seven']
  lines.forEach((s,i)=>ctx.fillText(s,100,150+i*110));const question=c.toDataURL('image/png').split(',')[1];ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black';ctx.fillText('Answer key',100,150);ctx.fillText('1-B',100,300);return [question,c.toDataURL('image/png').split(',')[1]]
 })
 const doc=await PDFDocument.create();for(const raster of rasters){const img=await doc.embedPng(Buffer.from(raster,'base64'));doc.addPage([600,800]).drawImage(img,{x:0,y:0,width:600,height:800})}
 await page.getByLabel('PDF file').setInputFiles({name:'scan.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())})
 await page.getByRole('button',{name:'Detect entire PDF'}).click()
 await expect(page.getByText(/Question suggestions created: 1/)).toBeVisible({timeout:110000})
 await expect(page.getByText(/Suggested questions on page: 1 · OCR/)).toBeVisible()
 await expect(page.getByText(/1 key candidates · 1 confident suggestions/)).toBeVisible()
 await expect(page.getByRole('button',{name:'Create DuayenPDF ZIP'})).toBeDisabled()
})
