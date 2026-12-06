import {test,expect,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {PDFDocument} from 'pdf-lib'
import {unzipSync} from 'fflate'
const root='/claudevizit/'
const open=(page:Page,tool:string)=>page.goto(root+'?tool='+tool+'&lang=en')
async function download(page:Page,name='Download'){
 const pending=page.waitForEvent('download');await page.getByRole('button',{name,exact:true}).click();return readFile((await (await pending).path())!)
}
test('P20-FINAL protect dirty demo, decline navigation and browser back, confirm clear',async({page})=>{
 await open(page,'home');await page.getByRole('button',{name:/Shrink photo/}).click()
 await page.getByRole('button',{name:'Open advanced settings full screen'}).click()
 await expect(page).toHaveURL(/tool=target/)
 await page.getByRole('button',{name:'Use sample image'}).click()
 await expect(page.getByTestId('image-source')).toContainText('claudevizit-demo-photo.png')
 page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Back to tools'}).click()
 await expect(page.getByTestId('image-source')).toBeVisible()
 page.once('dialog',d=>d.dismiss());await page.goBack()
 await expect(page.getByTestId('image-source')).toBeVisible();await expect(page).toHaveURL(/tool=target/)
 page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Clear session'}).click()
 await expect(page.getByTestId('image-source')).toBeVisible()
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Clear session'}).click()
 await expect(page.getByTestId('image-source')).toHaveCount(0)
 await page.getByRole('button',{name:'Back to tools'}).click();await expect(page.getByRole('searchbox')).toBeVisible()
})
test('S02 demo photos to PDF, merge actual output, split ordered pages and reopen',async({page})=>{
 await open(page,'pdf-create');await page.getByRole('button',{name:'Use sample images'}).click()
 await expect(page.getByTestId('pdf-page-count')).toHaveText('2 pages')
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 await expect(page.getByTestId('pdf-output')).toBeVisible();const first=await download(page);expect((await PDFDocument.load(first)).getPageCount()).toBe(2)
 const other=await PDFDocument.create();other.addPage([123,456]);const second=Buffer.from(await other.save())
 await open(page,'pdf-merge');await page.getByLabel('PDF tool files').setInputFiles([{name:'images.pdf',mimeType:'application/pdf',buffer:first},{name:'other.pdf',mimeType:'application/pdf',buffer:second}])
 await expect(page.getByTestId('pdf-page-count')).toHaveText('3 pages');await page.getByRole('button',{name:'Create PDF',exact:true}).click();await expect(page.getByTestId('pdf-output')).toBeVisible()
 const merged=await download(page);expect((await PDFDocument.load(merged)).getPage(2).getWidth()).toBe(123)
 await open(page,'pdf-split');await page.getByLabel('PDF tool files').setInputFiles({name:'merged.pdf',mimeType:'application/pdf',buffer:merged})
 await expect(page.getByTestId('pdf-page-count')).toHaveText('3 pages');await page.getByLabel(/Page selection/).fill('3,1');await page.getByLabel('Split mode').selectOption('each')
 await page.getByRole('button',{name:'Create PDF',exact:true}).click();await expect(page.getByTestId('pdf-output')).toBeVisible()
 const zip=unzipSync(await download(page));const docs=await Promise.all(Object.values(zip).map(v=>PDFDocument.load(v)));expect(docs).toHaveLength(2);expect(docs[0].getPage(0).getWidth()).toBe(123);expect(docs[1].getPageCount()).toBe(1)
})

test('S03 sample document OCR, filter and reviewed TXT plus PDF output',async({page})=>{
 await open(page,'text-ocr');await page.getByRole('button',{name:'Use sample document'}).click()
 await expect(page.getByRole('button',{name:/1 · claudevizit-demo-text/})).toBeVisible()
 await page.getByRole('button',{name:'Reset image'}).click()
 await page.getByRole('slider').first().fill('2');await page.getByRole('combobox',{name:'Filter',exact:true}).selectOption('auto')
 await page.getByLabel('OCR language').selectOption('eng')
 await page.getByRole('button',{name:'Extract text / rescan'}).click()
 await expect(page.getByLabel('Editable text')).toHaveValue(/synthetic test text/i,{timeout:110000})
 await expect(page.getByRole('button',{name:'Extract text / rescan'})).toBeEnabled()
 await page.getByLabel('Editable text').fill('Reviewed synthetic document')
 expect((await download(page,'Download combined TXT')).toString()).toBe('Reviewed synthetic document')
 await page.getByRole('button',{name:'Confirm all pages for PDF'}).click()
 await expect(page.getByRole('button',{name:'Create PDF from document'})).toBeEnabled()
 await page.getByRole('button',{name:'Create PDF from document'}).click()
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 await expect(page.getByTestId('pdf-output')).toBeVisible()
 expect((await PDFDocument.load(await download(page))).getPageCount()).toBe(1)
})
test('S04 verified metadata cleanup then opaque pixel redaction of output',async({page})=>{
 const {PNG}=await import('pngjs')
 const fixture=JSON.parse(await readFile(new URL('./fixtures/privacy-synthetic.json',import.meta.url),'utf8'))
 await open(page,'clean-photo');await page.getByLabel('Choose file').setInputFiles({name:'sample.jpg',mimeType:'image/jpeg',buffer:Buffer.from(fixture.jpeg,'base64')})
 await page.getByRole('button',{name:'Create cleaned PNG'}).click();await expect(page.getByTestId('privacy-result')).toBeVisible()
 const cleaned=await download(page);expect(PNG.sync.read(cleaned).width).toBeGreaterThan(0)
 for(const k of ['eXIf','iTXt','tEXt','zTXt','Exif','XMP'])expect(cleaned.includes(Buffer.from(k))).toBe(false)
 await open(page,'image-redact');await page.getByLabel('Choose file').setInputFiles({name:'cleaned.png',mimeType:'image/png',buffer:cleaned})
 await expect(page.getByAltText('Source preview')).toBeVisible()
 await page.getByLabel('x (%)',{exact:true}).fill('0');await page.getByLabel('y (%)',{exact:true}).fill('0');await page.getByLabel('width (%)',{exact:true}).fill('20');await page.getByLabel('height (%)',{exact:true}).fill('20')
 await page.getByRole('button',{name:'Add redaction area'}).click();await page.getByRole('button',{name:'Create output'}).click();await expect(page.getByTestId('privacy-result')).toBeVisible()
 const out=PNG.sync.read(await download(page)),source=PNG.sync.read(cleaned);expect([out.width,out.height]).toEqual([source.width,source.height])
 expect([...out.data.subarray(0,4)]).toEqual([0,0,0,255]);expect([...out.data.subarray(-4)]).toEqual([...source.data.subarray(-4)])
})

test('S06 web workflow demo and bad file, retry, independently decoded partial ZIP',async({page})=>{
 await open(page,'workflow-web');await page.getByRole('button',{name:'Use sample image'}).click()
 await expect(page.getByText('claudevizit-demo-photo.png',{exact:true})).toBeVisible()
 await page.getByLabel('Choose files',{exact:true}).setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('invalid')})
 await page.getByRole('button',{name:'Start workflow',exact:true}).click()
 await expect(page.getByRole('status').filter({hasText:'1/2 done · 1 failed'})).toBeVisible({timeout:90000})
 await page.getByRole('button',{name:'Retry',exact:true}).click()
 await expect(page.getByRole('status').filter({hasText:'1/2 done · 1 failed'})).toBeVisible({timeout:90000})
 const files=unzipSync(await download(page,'Download successful ZIP'));expect(Object.keys(files)).toHaveLength(1)
 const bytes=Buffer.from(Object.values(files)[0]);expect(bytes.toString('ascii',8,12)).toBe('WEBP')
 const dimensions=await page.evaluate(async data=>{const b=await createImageBitmap(await (await fetch('data:image/webp;base64,'+data)).blob());const result=[b.width,b.height];b.close();return result},bytes.toString('base64'))
 expect(dimensions).toEqual([1200,800])
})
test('S07 template settings, sample execution, save/reload, rerun and JSON import',async({page})=>{
 await open(page,'workflow-commerce');await page.getByLabel('Template name').fill('P20 synthetic template')
 await page.getByLabel('Format',{exact:true}).selectOption('image/png');await page.getByLabel('Width',{exact:true}).fill('120');await page.getByLabel('Height',{exact:true}).fill('120')
 await page.getByRole('button',{name:'Use sample image'}).click();await expect(page.getByText('claudevizit-demo-photo.png',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Try sample'}).click();await expect(page.getByAltText('Sample output')).toBeVisible()
 await page.getByRole('button',{name:'Save template',exact:true}).click();await expect(page.getByRole('button',{name:'P20 synthetic template',exact:true})).toBeVisible()
 // Explicitly discard only temporary sample; saved template remains.
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Clear session'}).click()
 await page.reload();await page.getByRole('button',{name:'P20 synthetic template',exact:true}).click()
 await page.getByRole('button',{name:'Use sample image'}).click();await expect(page.getByText('claudevizit-demo-photo.png',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Start workflow',exact:true}).click();await expect(page.getByRole('status').filter({hasText:'1/1 done · 0 failed'})).toBeVisible()
 const {PNG}=await import('pngjs');const files=unzipSync(await download(page,'Download successful ZIP'));const png=PNG.sync.read(Buffer.from(Object.values(files)[0]));expect([png.width,png.height]).toEqual([120,120])
 await page.getByRole('button',{name:'Clear session'}).click();const bytes=await download(page,'Export template');expect(JSON.parse(bytes.toString()).templates[0].name).toBe('P20 synthetic template')
 await page.getByLabel('Import templates').setInputFiles({name:'template.json',mimeType:'application/json',buffer:bytes});await page.getByRole('button',{name:'Save as new copies'}).click();await expect(page.getByRole('button',{name:'P20 synthetic template',exact:true})).toHaveCount(2)
})

test('S09 one prepared offline context for PDF, image, OCR, workflow, card and Claude boundary',async({page,context})=>{
 await page.goto(root+'?tool=home&lang=tr')
 await page.getByRole('button',{name:/^Kartvizit tara Kamerayla/}).click()
 await page.getByRole('button',{name:'OCR kaynaklarını indir'}).click()
 await expect(page.getByText('Çevrimdışı tarama hazır',{exact:true})).toBeVisible({timeout:60000})
 await open(page,'pdf-create');await page.getByRole('button',{name:'Prepare PDF resources'}).click();await expect(page.getByText('PDF resources prepared.',{exact:true})).toBeVisible({timeout:90000})
 await context.setOffline(true)
 try{
  await page.reload();await page.getByRole('button',{name:'Use sample images'}).click();await expect(page.getByTestId('pdf-page-count')).toHaveText('2 pages')
  await page.getByRole('button',{name:'Create PDF',exact:true}).click();await expect(page.getByTestId('pdf-output')).toBeVisible();expect((await PDFDocument.load(await download(page))).getPageCount()).toBe(2)
  await open(page,'target');await page.getByRole('button',{name:'Use sample image'}).click();await expect(page.getByTestId('image-source')).toBeVisible()
  await page.getByRole('button',{name:'500 KB',exact:true}).click();await page.getByRole('button',{name:'Process image'}).click();await expect(page.getByTestId('image-result')).toBeVisible()
  const pending=page.waitForEvent('download');await page.getByRole('link',{name:'Download',exact:true}).click();expect((await readFile((await(await pending).path())!)).length).toBeLessThanOrEqual(500000)
  await open(page,'text-ocr');await page.getByRole('button',{name:'Use sample document'}).click();await expect(page.getByRole('button',{name:/claudevizit-demo-text/})).toBeVisible()
  await page.getByLabel('OCR language').selectOption('eng');await page.getByRole('button',{name:'Extract text / rescan'}).click();await expect(page.getByLabel('Editable text')).toHaveValue(/synthetic test text/i,{timeout:90000})
  expect((await download(page,'Download combined TXT')).toString()).toMatch(/synthetic test text/i)
  await open(page,'workflow-web');await page.getByRole('button',{name:'Use sample image'}).click();await expect(page.getByText('claudevizit-demo-photo.png',{exact:true})).toBeVisible()
  await page.getByRole('button',{name:'Start workflow'}).click();await expect(page.getByRole('status').filter({hasText:'1/1 done · 0 failed'})).toBeVisible()
  expect(Object.keys(unzipSync(await download(page,'Download successful ZIP')))).toHaveLength(1)
  await open(page,'scan');await page.getByRole('button',{name:'Use sample card'}).click();await page.getByRole('button',{name:'Start scan'}).click()
  await expect(page.getByLabel('Full name',{exact:true})).not.toHaveValue('',{timeout:90000})
  await page.getByRole('button',{name:'Close',exact:true}).click()
  await page.getByRole('navigation').getByRole('button',{name:'Home',exact:true}).filter({visible:true}).click();await page.getByRole('button',{name:/^Scan business card Take or choose/}).click();await page.getByText('Other ways to add',{exact:true}).click()
  await page.getByRole('button',{name:/^JSON transfer/}).click();await expect(page.getByText(/No internet connection/)).toBeVisible()
 }finally{await context.setOffline(false)}
})

test('P20-FINAL 17 primary routes, two locales and themes at seven widths',async({page})=>{
 test.setTimeout(180000)
 const routes=['home','tools','scan','archive','bridge','my-card','insights','compress','document','text-ocr','pdf-create','image-redact','prepare-document','batch-compress','workflow-web','education','settings']
 for(const lang of ['tr','en'])for(const theme of ['light','dark']){
  await page.goto(root);await page.evaluate(({lang,theme})=>{const raw=JSON.parse(localStorage.getItem('kartvizit-settings')??'{}');localStorage.setItem('kartvizit-settings',JSON.stringify({...raw,language:lang,theme}))},{lang,theme})
  for(const route of routes){
   await page.goto(root+'?tool='+route+'&lang='+lang)
   await page.locator('main').waitFor()
   // Wait for actual lazy route content rather than testing loading skeleton.
   await expect(page.locator('main').locator('h1,h2').first()).toBeVisible()
   await expect(page.locator('html')).toHaveAttribute('lang',lang)
   await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
   for(const width of [320,375,390,430,768,1024,1440]){
    await page.setViewportSize({width,height:900})
    expect(await page.evaluate(()=>document.documentElement.scrollWidth),route+' '+lang+' '+theme+' '+width).toBeLessThanOrEqual(width)
   }
  }
 }
})


test('P20-FINAL image download does not discharge edited document text',async({page})=>{
 await open(page,'text-ocr');await page.getByRole('button',{name:'Use sample document'}).click()
 await expect(page.getByRole('button',{name:/claudevizit-demo-text/})).toBeVisible()
 await page.getByRole('button',{name:'Confirm / preview page'}).click()
 await expect(page.getByTestId('document-dimensions')).toBeVisible()
 await page.getByLabel('Editable text').fill('Unsaved reviewed OCR text')
 await download(page,'Download image')
 page.once('dialog',d=>d.dismiss());await page.getByRole('button',{name:'Tools',exact:true}).click()
 await expect(page.getByLabel('Editable text')).toHaveValue('Unsaved reviewed OCR text')
 expect((await download(page,'Download combined TXT')).toString()).toBe('Unsaved reviewed OCR text')
 await page.getByRole('button',{name:'Tools',exact:true}).click();await expect(page.getByRole('searchbox')).toBeVisible()
})
