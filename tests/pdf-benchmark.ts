import {test,expect} from '@playwright/test'
import {PDFDocument,StandardFonts} from 'pdf-lib'
import {readFile,writeFile} from 'node:fs/promises'
test('P15 PDF open, preview, copy and output verification benchmark',async({page})=>{
 test.setTimeout(300000)
 const results=[]
 for(const count of [1,5,10,20,50,100]){
  const source=await PDFDocument.create(),font=await source.embedFont(StandardFonts.Helvetica);for(let i=0;i<count;i++){const p=source.addPage([595+i%2*17,842]);p.drawText('Synthetic page '+(i+1),{x:30,y:600,font,size:20})}
  const bytes=Buffer.from(await source.save());await page.goto('/claudevizit/?tool=pdf-merge&lang=en')
  const start=Date.now();await page.getByLabel('PDF tool files').setInputFiles({name:'benchmark.pdf',mimeType:'application/pdf',buffer:bytes})
  await expect(page.getByTestId('pdf-page-count')).toHaveText(count+' pages');const openMs=Date.now()-start
  await expect(page.getByAltText('Preview',{exact:true})).toBeVisible();const previewMs=Date.now()-start-openMs
  const copyStart=Date.now();await page.getByRole('button',{name:'Create PDF',exact:true}).click();await expect(page.getByTestId('pdf-output')).toBeVisible();const copyMs=Date.now()-copyStart
  const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();const output=await readFile((await (await pending).path())!)
  const reopened=await PDFDocument.load(output);expect(reopened.getPageCount()).toBe(count);expect(reopened.getPages().map(p=>p.getWidth())).toEqual(source.getPages().map(p=>p.getWidth()))
  results.push({count,inputBytes:bytes.length,outputBytes:output.length,openMs,previewMs,copyMs})
 }
 await writeFile(process.env.P15_PDF_OUTPUT??'pdf-benchmark.json',JSON.stringify(results,null,2))
})
test('P15 synthetic image-heavy PDF compression and target measurement',async({page})=>{
 await page.goto('/claudevizit/?tool=pdf-compress&lang=en')
 const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1600;c.height=1200;const ctx=c.getContext('2d')!,data=ctx.createImageData(c.width,c.height);let x=197;for(let i=0;i<data.data.length;i+=4){x=(Math.imul(x,1664525)+1013904223)>>>0;data.data[i]=x>>>24;data.data[i+1]=(x>>>16)&255;data.data[i+2]=(x>>>8)&255;data.data[i+3]=255}ctx.putImageData(data,0,0);return c.toDataURL().split(',')[1]}),'base64')
 const doc=await PDFDocument.create(),image=await doc.embedPng(png);doc.addPage([600,450]).drawImage(image,{x:0,y:0,width:600,height:450})
 const bytes=Buffer.from(await doc.save());await page.getByLabel('PDF tool files').setInputFiles({name:'image-heavy.pdf',mimeType:'application/pdf',buffer:bytes})
 await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages');await page.getByLabel('I explicitly accept a rasterized PDF').check();await page.getByRole('button',{name:'500 KB',exact:true}).click()
 const started=Date.now();await page.getByRole('button',{name:'Create PDF',exact:true}).click();await expect(page.getByTestId('pdf-output')).toBeVisible({timeout:90000});const elapsedMs=Date.now()-started
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();const result=await readFile((await (await pending).path())!);const reopened=await PDFDocument.load(result);expect(reopened.getPageCount()).toBe(1);expect(reopened.getPage(0).getWidth()).toBe(600);expect(reopened.getPage(0).getHeight()).toBe(450);expect(result.length).toBeLessThanOrEqual(500000)
 await expect(page.getByTestId('pdf-summary')).toContainText('Target reached')
 await writeFile(process.env.P15_COMPRESS_OUTPUT??'pdf-compress-benchmark.json',JSON.stringify({inputBytes:bytes.length,outputBytes:result.length,targetBytes:500000,elapsedMs,summary:await page.getByTestId('pdf-summary').textContent()},null,2))
})
test('P15 large 12MP phone photo to PDF',async({page})=>{
 await page.goto('/claudevizit/?tool=pdf-create&lang=en')
 const png=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=4000;c.height=3000;const ctx=c.getContext('2d')!;const gradient=ctx.createLinearGradient(0,0,4000,3000);gradient.addColorStop(0,'#193b58');gradient.addColorStop(1,'#f0debb');ctx.fillStyle=gradient;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='white';ctx.font='120px Arial';ctx.fillText('Synthetic 12 MP',200,500);return c.toDataURL('image/jpeg',.95).split(',')[1]}),'base64')
 const start=Date.now();await page.getByLabel('PDF tool files').setInputFiles({name:'phone.jpg',mimeType:'image/jpeg',buffer:png});await expect(page.getByTestId('pdf-page-count')).toHaveText('1 pages');const openMs=Date.now()-start
 const createStart=Date.now();await page.getByRole('button',{name:'Create PDF',exact:true}).click();await expect(page.getByTestId('pdf-output')).toBeVisible();const createMs=Date.now()-createStart
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Download',exact:true}).click();const output=await readFile((await (await pending).path())!);const reopened=await PDFDocument.load(output);expect(reopened.getPageCount()).toBe(1);expect(reopened.getPage(0).getWidth()).toBeGreaterThan(reopened.getPage(0).getHeight())
 await writeFile(process.env.P15_PHOTO_OUTPUT??'pdf-photo-benchmark.json',JSON.stringify({sourcePixels:12000000,inputBytes:png.length,outputBytes:output.length,openMs,createMs,pageWidth:reopened.getPage(0).getWidth(),pageHeight:reopened.getPage(0).getHeight()},null,2))
})
