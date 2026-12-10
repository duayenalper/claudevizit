import {expect,test} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {unzipSync} from 'fflate'
import {PDFDocument} from 'pdf-lib'

const root='/claudevizit/'
test('product hub links to independent pages, adapts and opens offline',async({page,context})=>{
 await page.goto(root+'?lang=en')
 await expect(page.getByRole('heading',{name:'What would you like to do today?'})).toBeVisible()
 for(const id of ['cards','imagebatch','docprep','questionprep']){
  const link=page.locator('.product-grid a[href="'+root+id+'/"]')
  await expect(link).toBeVisible()
  await link.click()
  await expect(page).toHaveURL(new RegExp('/'+id+'/$'))
  await expect(page.getByRole('link',{name:'All apps'})).toBeVisible()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth))
  await page.getByRole('link',{name:'All apps'}).click()
  await expect(page.getByRole('heading',{name:'What would you like to do today?'})).toBeVisible()
 }
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
 await context.setOffline(true)
 for(const id of ['cards','imagebatch','docprep','questionprep']){
  await page.goto(root+id+'/')
  await expect(page.getByRole('link',{name:'All apps'})).toBeVisible()
 }
 await context.setOffline(false)
})

test('ImageBatch creates real ZIP with web images and names',async({page})=>{
 await page.goto(root+'imagebatch/?lang=en')
 await page.getByRole('button',{name:'Use sample',exact:true}).click()
 await expect(page.getByText('3 files',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Preview first file'}).click()
 await expect(page.getByAltText('Sample output')).toBeVisible()
 await page.getByRole('button',{name:'Start batch'}).click()
 await expect(page.getByText('3/3',{exact:true})).toBeVisible({timeout:60000})
 const pending=page.waitForEvent('download')
 await page.getByRole('button',{name:'Download ZIP'}).click()
 const files=unzipSync(await readFile((await (await pending).path())!))
 expect(Object.keys(files)).toEqual(['web-001.webp','web-002.webp','web-003.webp'])
 for(const bytes of Object.values(files)){expect(Buffer.from(bytes).toString('ascii',0,4)).toBe('RIFF');expect(Buffer.from(bytes).toString('ascii',8,12)).toBe('WEBP')}
})

test('DocPrep generates PDF from two images and extracts text from a new PDF',async({page})=>{
 await page.goto(root+'docprep/?lang=en')
 await page.getByRole('button',{name:/Images to PDF/}).click()
 await expect(page).toHaveURL(/mode=pdf-create/)
 await page.getByRole('button',{name:'Use sample images'}).click()
 await expect(page.getByTestId('pdf-page-count')).toHaveText('2 pages')
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 await expect(page.getByTestId('pdf-output')).toBeVisible({timeout:90000})
 const pending=page.waitForEvent('download')
 await page.getByRole('button',{name:'Download',exact:true}).click()
 expect((await PDFDocument.load(await readFile((await (await pending).path())!))).getPageCount()).toBe(2)
 await page.getByRole('button',{name:'Back to tools'}).click()
 await page.getByRole('button',{name:/PDF to text/}).click()
 const doc=await PDFDocument.create();doc.addPage().drawText('Product acceptance sample')
 await page.getByLabel('PDF tool files').setInputFiles({name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())})
 await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages')
 await page.getByRole('button',{name:'Extract text',exact:true}).click()
 await expect(page.getByLabel('Editable text')).toHaveValue(/Product acceptance sample/)
})

test('DocPrep tool catalog opens each supported operation on its own URL',async({page})=>{
 await page.goto(root+'docprep/?lang=en')
 for(const [label,mode,heading] of [
  ['Scan document','document','Document scanner'],['Merge PDFs','pdf-merge','Merge PDF'],['Split PDF','pdf-split','Split PDF'],
  ['Edit pages','pdf-edit','Edit PDF pages'],['Reduce scanned PDF size','pdf-compress','Reduce scanned PDF size'],['Image to text','text-ocr','Extract text from image'],
  ['PDF to image','pdf-render','PDF to images'],['Two-sided document','two-sided','Two-sided document'],
 ]){
  await page.getByRole('button',{name:new RegExp('^'+label)}).click()
  await expect(page).toHaveURL(new RegExp('mode='+mode))
  await expect(page.getByRole('heading',{name:new RegExp(heading,'i')})).toBeVisible()
  await page.getByRole('button',{name:/^Back to tools$|^Document tools$/}).click()
  await expect(page.getByRole('heading',{name:'Prepare documents and PDFs'})).toBeVisible()
 }
})

test('ImageBatch comparison and partial failure are understandable',async({page})=>{
 await page.goto(root+'imagebatch/?lang=en')
 await page.getByRole('button',{name:'Use sample',exact:true}).click()
 await expect(page.getByText('3 files',{exact:true})).toBeVisible()
 await page.getByLabel('Image files').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')})
 await page.getByRole('button',{name:'Preview first file'}).click()
 await expect(page.getByAltText('Original image')).toBeVisible()
 await expect(page.getByAltText('Sample output')).toBeVisible()
 await page.getByRole('button',{name:'Start batch'}).click()
 await expect(page.getByText('3/4',{exact:true})).toBeVisible({timeout:90000})
 await expect(page.getByText(/Unsupported or corrupt file/)).toBeVisible()
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download ZIP'}).click()
 expect(Object.keys(unzipSync(await readFile((await(await pending).path())!)))).toHaveLength(3)
 page.once('dialog',d=>d.accept())
 await page.getByRole('button',{name:'Change settings for remaining files'}).click()
 await expect(page.getByText('1 files',{exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'Custom',exact:true})).toBeEnabled()
})

test('DocPrep prepares reviewed pages directly for PDF and identifies lossy scanned compression',async({page})=>{
 await page.goto(root+'docprep/?lang=en')
 await page.getByRole('button',{name:/^Scan document/}).click()
 await page.getByRole('button',{name:'Use sample document'}).click()
 await expect(page.getByRole('button',{name:/1 · claudevizit-demo-text/})).toBeVisible()
 await expect(page.getByText('Optional: extract text',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Prepare all pages for PDF'}).click()
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 await expect(page.getByTestId('pdf-output')).toBeVisible({timeout:90000})
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click()
 expect((await PDFDocument.load(await readFile((await(await pending).path())!))).getPageCount()).toBe(1)
 await page.getByRole('button',{name:'Document tools'}).click()
 await page.getByRole('button',{name:/^Reduce scanned PDF size/}).click()
 await expect(page.getByText(/Designed for photo and scanned PDFs/)).toBeVisible()
})

test('ImageBatch processes a synthetic 12 MP camera-sized input within bounds',async({page})=>{
 await page.goto(root+'imagebatch/?lang=en')
 const encoded=await page.evaluate(()=>{
  const canvas=document.createElement('canvas');canvas.width=4000;canvas.height=3000
  const ctx=canvas.getContext('2d')!,g=ctx.createLinearGradient(0,0,4000,3000)
  g.addColorStop(0,'#136f63');g.addColorStop(1,'#f0c987');ctx.fillStyle=g;ctx.fillRect(0,0,4000,3000)
  for(let i=0;i<70;i++){ctx.fillStyle=i%2?'#122b21':'#f4ebd0';ctx.fillRect(i*57,(i*71)%2800,84,120)}
  return canvas.toDataURL('image/jpeg',.92).split(',')[1]
 })
 await page.getByLabel('Image files').setInputFiles({name:'camera-sized.jpg',mimeType:'image/jpeg',buffer:Buffer.from(encoded,'base64')})
 await page.getByRole('button',{name:'Start batch'}).click()
 await expect(page.getByText('1/1',{exact:true})).toBeVisible({timeout:90000})
 await expect(page.getByText(/1600×1200/)).toBeVisible()
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download ZIP'}).click()
 const zip=unzipSync(await readFile((await(await pending).path())!))
 expect(Object.keys(zip)).toHaveLength(1)
 expect(Buffer.from(Object.values(zip)[0]).toString('ascii',8,12)).toBe('WEBP')
})
