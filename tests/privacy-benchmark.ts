import {test,expect} from '@playwright/test'
import {PDFDocument,StandardFonts} from 'pdf-lib'
import {readFile,writeFile} from 'node:fs/promises'
import {PNG} from 'pngjs'
test('P16 synthetic high resolution image and PDF privacy benchmark',async({page})=>{
 test.setTimeout(180000)
 const results=[]
 await page.goto('/claudevizit/?tool=clean-photo&lang=en')
 const jpeg=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=4000;c.height=3000;const x=c.getContext('2d')!;const g=x.createLinearGradient(0,0,4000,3000);g.addColorStop(0,'#112233');g.addColorStop(1,'#eeeecc');x.fillStyle=g;x.fillRect(0,0,4000,3000);return c.toDataURL('image/jpeg',.92).split(',')[1]}),'base64')
 let start=Date.now();await page.getByLabel('Choose file').setInputFiles({name:'phone.jpg',mimeType:'image/jpeg',buffer:jpeg});await expect(page.getByText(/4000 × 3000/)).toBeVisible();const inspectMs=Date.now()-start
 start=Date.now();await page.getByRole('button',{name:'Create cleaned PNG'}).click();await expect(page.getByTestId('privacy-result')).toBeVisible({timeout:60000});let elapsedMs=Date.now()-start
 let pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();let out=await readFile((await (await pending).path())!);const png=PNG.sync.read(out);expect(png.width).toBe(4000);expect(png.height).toBe(3000);results.push({operation:'metadata-clean-12MP',inputBytes:jpeg.length,outputBytes:out.length,inspectMs,elapsedMs})
 const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica);for(let i=0;i<5;i++){const p=doc.addPage([400,300]);p.drawText('SYNTHETIC '+i,{x:80,y:210,font,size:20})}const source=Buffer.from(await doc.save())
 await page.goto('/claudevizit/?tool=pdf-redact&lang=en');await page.getByLabel('Choose file').setInputFiles({name:'source.pdf',mimeType:'application/pdf',buffer:source});await expect(page.getByAltText('Source preview')).toBeVisible();await page.getByRole('button',{name:'Add redaction area'}).click();await page.getByLabel('I accept rasterization').check()
 start=Date.now();await page.getByRole('button',{name:'Create output'}).click();await expect(page.getByTestId('privacy-result')).toBeVisible({timeout:60000});elapsedMs=Date.now()-start;pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();out=await readFile((await (await pending).path())!);expect((await PDFDocument.load(out)).getPageCount()).toBe(5);results.push({operation:'raster-redact-5-pages',inputBytes:source.length,outputBytes:out.length,elapsedMs})
 await writeFile(process.env.P16_PRIVACY_OUTPUT??'privacy-benchmark.json',JSON.stringify(results,null,2))
})
test('P16 raster output excludes synthetic form, attachment and old document metadata',async({page})=>{
 const d=await PDFDocument.create(),font=await d.embedFont(StandardFonts.Helvetica),p=d.addPage([400,300]);p.drawText('SYNTHETIC PRIVATE TEXT',{x:80,y:210,font,size:18});const form=d.getForm(),field=form.createTextField('synthetic-field');field.setText('SYNTHETIC VALUE');field.addToPage(p,{x:25,y:40,width:150,height:30});d.setAuthor('Synthetic author');await d.attach(new TextEncoder().encode('SYNTHETIC ATTACHMENT'),'test.txt',{mimeType:'text/plain'})
 const second=d.addPage([300,500]);second.setRotation((await import('pdf-lib')).degrees(90));const source=Buffer.from(await d.save())
 await page.goto('/claudevizit/?tool=pdf-redact&lang=en');await page.getByLabel('Choose file').setInputFiles({name:'synthetic.pdf',mimeType:'application/pdf',buffer:source});await expect(page.getByAltText('Source preview')).toBeVisible();await page.getByRole('button',{name:'Add redaction area'}).click();await page.getByLabel('I accept rasterization').check();await page.getByRole('button',{name:'Create output'}).click();await expect(page.getByTestId('privacy-result')).toBeVisible({timeout:90000})
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();const bytes=await readFile((await (await pending).path())!),out=await PDFDocument.load(bytes,{updateMetadata:false}),{PDFName}=await import('pdf-lib')
 expect(out.getPageCount()).toBe(2);expect(out.getPage(1).getWidth()).toBe(500);expect(out.getPage(1).getHeight()).toBe(300);expect(out.getAuthor()).toBeUndefined();expect(out.catalog.has(PDFName.of('Names'))).toBe(false);expect(out.getForm().getFields()).toHaveLength(0);expect((await PDFDocument.load(source)).getForm().getFields()).toHaveLength(1)
})
test('P16 WebP input supported by Chromium converts to verified PNG',async({page})=>{
 await page.goto('/claudevizit/?tool=clean-photo&lang=en')
 const data=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=200;c.height=120;c.getContext('2d')!.fillRect(10,10,80,50);return c.toDataURL('image/webp').split(',')[1]})
 const source=Buffer.from(data,'base64');expect(source.toString('ascii',8,12)).toBe('WEBP')
 await page.getByLabel('Choose file').setInputFiles({name:'source.webp',mimeType:'image/webp',buffer:source});await expect(page.getByText(/webp · 200 × 120/)).toBeVisible();await page.getByRole('button',{name:'Create cleaned PNG'}).click();await expect(page.getByTestId('privacy-result')).toBeVisible()
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();const output=PNG.sync.read(await readFile((await (await pending).path())!));expect(output.width).toBe(200);expect(output.height).toBe(120)
})
