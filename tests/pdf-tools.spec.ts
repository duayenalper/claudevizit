import {test,expect,type Page} from '@playwright/test'
import {PDFDocument,StandardFonts,degrees} from 'pdf-lib'
import {readFile} from 'node:fs/promises'
import {unzipSync} from 'fflate'
async function fixture(n=3){
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica)
 for(let i=0;i<n;i++){const p=doc.addPage([400+i,500+i]);p.drawText('Synthetic page '+(i+1),{x:20,y:420,size:20,font});if(i===1)p.setRotation(degrees(90))}
 return Buffer.from(await doc.save())
}
async function image(page:Page){return Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,800,600);ctx.fillStyle='black';ctx.font='44px Arial';ctx.fillText('Synthetic document words',30,90);return c.toDataURL().split(',')[1]}),'base64')}
async function open(page:Page,mode:string){await page.goto('/claudevizit/?tool='+mode+'&lang=en');await expect(page.getByLabel('PDF tool files')).toBeAttached()}
async function addPdf(page:Page,buffer:Buffer,name='source.pdf'){await page.getByLabel('PDF tool files').setInputFiles({name,mimeType:'application/pdf',buffer})}
async function download(page:Page){await expect(page.getByTestId('pdf-output')).toBeVisible({timeout:90000});const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();return readFile((await (await pending).path())!)}
test('P15 images to PDF with ordered pages and actual output',async({page})=>{
 await open(page,'pdf-create');const buffer=await image(page)
 await page.getByLabel('PDF tool files').setInputFiles([{name:'a.png',mimeType:'image/png',buffer},{name:'b.png',mimeType:'image/png',buffer}])
 await expect(page.getByTestId('pdf-page-count')).toHaveText('2 pages')
 await page.getByRole('button',{name:'2 · b.png'}).click();await page.getByRole('button',{name:'Rotate 90°'}).click()
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 const doc=await PDFDocument.load(await download(page));await expect(page.getByTestId('pdf-output').locator('..').getByAltText('Preview')).toBeVisible();expect(doc.getPageCount()).toBe(2);expect(doc.getPage(0).getWidth()).toBeGreaterThan(doc.getPage(0).getHeight());expect(doc.getPage(1).getHeight()).toBeGreaterThan(doc.getPage(1).getWidth())
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
})
test('P15 merge edit rotate duplicate remove and range split',async({page})=>{
 await open(page,'pdf-merge');const a=await fixture(2),b=await fixture(1)
 await page.getByLabel('PDF tool files').setInputFiles([{name:'a.pdf',mimeType:'application/pdf',buffer:a},{name:'b.pdf',mimeType:'application/pdf',buffer:b}])
 await expect(page.getByTestId('pdf-page-count')).toHaveText('3 pages')
 await page.getByRole('button',{name:'3 · b.pdf #1'}).click();await page.getByRole('button',{name:'Move up'}).click();await page.getByRole('button',{name:'Rotate 90°'}).click();await page.getByRole('button',{name:'Duplicate page'}).click()
 await expect(page.getByTestId('pdf-page-count')).toHaveText('4 pages')
 await page.getByRole('button',{name:'Remove page'}).click()
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 const doc=await PDFDocument.load(await download(page));expect(doc.getPageCount()).toBe(3);expect(doc.getPages().map(p=>p.getWidth())).toEqual([400,400,401]);expect(doc.getPage(1).getRotation().angle).toBe(90)
 await open(page,'pdf-split');await addPdf(page,await fixture());await expect(page.getByTestId('pdf-page-count')).toHaveText('3 pages')
 await page.getByLabel(/Page selection/).fill('3,1');await page.getByLabel('Split mode').selectOption('each');await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 const zip=unzipSync(await download(page));expect(Object.keys(zip)).toHaveLength(2);const docs=await Promise.all(Object.values(zip).map(x=>PDFDocument.load(x)));expect(docs.map(d=>d.getPage(0).getWidth())).toEqual([402,400])
})
test('P15 PDF text extraction, render and invalid file handling',async({page,browserName})=>{
 await open(page,'pdf-text');await addPdf(page,Buffer.from('bad pdf'),'bad.pdf');await expect(page.getByRole('alert')).toContainText('Cannot open PDF')
 await addPdf(page,await fixture());await expect(page.getByTestId('pdf-page-count')).toHaveText('3 pages')
 await page.getByRole('button',{name:'Extract text',exact:true}).click()
 await expect(page.getByLabel('Editable text')).toHaveValue(/Synthetic page 1[\s\S]*Synthetic page 3/)
 await open(page,'pdf-render');await addPdf(page,await fixture());await expect(page.getByTestId('pdf-page-count')).toHaveText('3 pages');await page.getByLabel(/Page selection/).fill('1')
 await page.getByLabel('Image format').selectOption('image/png');await page.getByRole('button',{name:'Create images'}).click()
 const png=await download(page);expect([...png.subarray(0,4)]).toEqual([137,80,78,71]);expect(png.readUInt32BE(16)).toBe(834);expect(png.readUInt32BE(20)).toBe(1042)
 await page.getByLabel('Image format').selectOption('image/jpeg');await page.getByRole('button',{name:'Create images'}).click();await expect(page.getByTestId('pdf-output')).toContainText('.jpg');const jpg=await download(page);expect([...jpg.subarray(0,3)]).toEqual([255,216,255])
 if(browserName==='chromium'){await page.getByLabel('Image format').selectOption('image/webp');await page.getByRole('button',{name:'Create images'}).click();await expect(page.getByTestId('pdf-output')).toContainText('.webp');const webp=await download(page);expect(webp.toString('ascii',0,4)).toBe('RIFF');expect(webp.toString('ascii',8,12)).toBe('WEBP')}
 await page.getByRole('button',{name:'Open in image tools'}).click();await expect(page.getByTestId('image-source')).toBeVisible()

})
test('P15 explicit raster optimization target status and preserved page count',async({page})=>{
 await open(page,'pdf-compress');await addPdf(page,await fixture(1));await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages')
 await expect(page.getByRole('button',{name:'Create PDF',exact:true})).toBeDisabled()
 await page.getByLabel('I explicitly accept a rasterized PDF').check()
 await page.getByLabel(/Target \(KB/).fill('0.001')
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 const out=await download(page);expect(out.length).toBeGreaterThan(1);expect((await PDFDocument.load(out)).getPageCount()).toBe(1);await expect(page.getByTestId('pdf-summary')).toContainText('Target not reached')
})
test('P15 P14 confirmed document PDF export preserves session and TXT',async({page})=>{
 await page.goto('/claudevizit/?tool=multi-document&lang=en');const buffer=await image(page)
 await page.getByLabel('Document files').setInputFiles({name:'scan.png',mimeType:'image/png',buffer})
 await expect(page.getByRole('button',{name:'1 · scan.png'})).toBeVisible()
 await page.getByRole('button',{name:'Confirm all pages for PDF'}).click()
 await page.getByRole('button',{name:'Create PDF from document'}).click()
 await page.getByRole('button',{name:'Create PDF',exact:true}).click()
 expect((await PDFDocument.load(await download(page))).getPageCount()).toBe(1)
 await expect(page.getByRole('button',{name:'1 · scan.png'})).toBeVisible()
 await expect(page.getByRole('button',{name:'Download combined TXT'})).toBeVisible()
})
test('P15 cold app avoids PDF dependencies and prepared PDF works offline',async({page,context})=>{
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()))
 await page.goto('/claudevizit/');await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));expect(requests.filter(r=>/pdf-(reader|writer)-|pdf-assets\//.test(r))).toEqual([])
 await open(page,'pdf-text');await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
 await page.getByRole('button',{name:'Prepare PDF resources'}).click();await expect(page.getByText('PDF resources prepared.',{exact:true})).toBeVisible({timeout:110000})
 await context.setOffline(true);await page.reload();await expect(page.getByLabel('PDF tool files')).toBeAttached();await addPdf(page,await fixture(1));await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages')
 await page.getByRole('button',{name:'Extract text',exact:true}).click();await expect(page.getByLabel('Editable text')).toHaveValue(/Synthetic page 1/)
 await context.setOffline(false)
})
test('P15 raster-only PDF text detection and explicit OCR',async({page})=>{
 await open(page,'pdf-text');const buffer=await image(page),doc=await PDFDocument.create(),png=await doc.embedPng(buffer),p=doc.addPage([800,600]);p.drawImage(png,{x:0,y:0,width:800,height:600})
 await addPdf(page,Buffer.from(await doc.save()));await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages')
 await page.getByRole('button',{name:'Extract text',exact:true}).click();await expect(page.getByTestId('pdf-summary')).toContainText('no selectable text');await expect(page.getByLabel('Editable text')).toHaveValue('')
 await page.getByRole('button',{name:'OCR selected pages'}).click();await expect(page.getByLabel('Editable text')).toHaveValue(/Synthetic document words/i,{timeout:110000})
})
test('P15 image tool handoff to PDF and SEO',async({page})=>{
 await page.goto('/claudevizit/fotograftan-pdf/');await expect(page.getByRole('link',{name:'Aracı aç'})).toHaveAttribute('href',/tool=pdf-create/)
 await page.goto('/claudevizit/?tool=compress&lang=en');const buffer=await image(page)
 await page.locator('input[type=file]').first().setInputFiles({name:'a.png',mimeType:'image/png',buffer})
 await page.getByRole('button',{name:'Process image'}).click();await expect(page.getByTestId('image-result')).toBeVisible()
 await page.getByRole('button',{name:'Create PDF'}).click();await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages')
 await page.getByRole('button',{name:'Create PDF',exact:true}).click();expect((await PDFDocument.load(await download(page))).getPageCount()).toBe(1)
})
test('P15 encrypted PDF rejection and Turkish embedded text',async({page})=>{
 const fixtures=JSON.parse(await readFile(new URL('./fixtures/pdf-synthetic.json',import.meta.url),'utf8')) as {encrypted:string;turkish:string}
 await open(page,'pdf-text');await addPdf(page,Buffer.from(fixtures.encrypted,'base64'),'encrypted.pdf');await expect(page.getByRole('alert')).toContainText('encrypted')
 await addPdf(page,Buffer.from(fixtures.turkish,'base64'),'turkish.pdf');await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages');await page.getByRole('button',{name:'Extract text',exact:true}).click()
 await expect(page.getByLabel('Editable text')).toHaveValue(/Türkçe: Çağrı, ışık, şüphe, öğüt, üzüm\./)
})
test('P15 cancellation of static preparation leaves no output',async({page})=>{
 await open(page,'pdf-create');await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
 await page.getByRole('button',{name:'Prepare PDF resources'}).click()
 await page.getByRole('button',{name:'Cancel',exact:true}).click()
 await expect(page.getByText('Processing cancelled.',{exact:true})).toBeVisible()
 await expect(page.getByTestId('pdf-output')).toHaveCount(0)
 await expect(page.getByTestId('pdf-page-count')).toHaveText('0 pages')
})
