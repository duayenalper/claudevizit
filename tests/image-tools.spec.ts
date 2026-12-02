import {test,expect,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
const root='/claudevizit/'
async function open(page:Page,tool='compress'){
 await page.goto(root+'?tool='+tool)
 await expect(page.getByRole('heading',{name:/Fotoğrafı küçült|Fotoğraf sıkıştır|Fotoğraf boyutlandır|Format değiştir/})).toBeVisible()
}
async function fixture(page:Page,format='image/png',width=640,height=480,noise=false){
 return Buffer.from(await page.evaluate(({format,width,height,noise})=>{
  const c=document.createElement('canvas');c.width=width;c.height=height
  const ctx=c.getContext('2d')!
  if(noise){const image=ctx.createImageData(width,height);let seed=123;for(let i=0;i<image.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)>>>0;image.data[i]=seed&255;image.data[i+1]=(seed>>>8)&255;image.data[i+2]=(seed>>>16)&255;image.data[i+3]=255}ctx.putImageData(image,0,0)}
  else{ctx.fillStyle='#21a066';ctx.fillRect(40,40,width-80,height-80)}
  return c.toDataURL(format,.95).split(',')[1]
 },{format,width,height,noise}),'base64')
}
async function input(page:Page,buffer:Buffer,name='test.png',mimeType='image/png'){
 await page.getByLabel('Görsel dosyası').setInputFiles({name,mimeType,buffer})
 await expect(page.getByRole('heading',{name:'Kaynak',exact:true})).toBeVisible()
}
async function process(page:Page){
 await page.getByRole('button',{name:'Görseli işle'}).click()
 await expect(page.getByTestId('image-result')).toBeVisible({timeout:60000})
}
async function download(page:Page){
 const event=page.waitForEvent('download');await page.getByRole('link',{name:'İndir',exact:true}).click();const d=await event
 const bytes=await readFile((await d.path())!);return {bytes,name:d.suggestedFilename()}
}
async function inspect(page:Page,bytes:Buffer,mime:string){
 return page.evaluate(async({base64,mime})=>{
  const blob=await (await fetch('data:'+mime+';base64,'+base64)).blob();const bitmap=await createImageBitmap(blob)
  const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;const ctx=c.getContext('2d')!;ctx.drawImage(bitmap,0,0)
  const result={width:bitmap.width,height:bitmap.height,pixel:[...ctx.getImageData(0,0,1,1).data]};bitmap.close();c.width=c.height=0;return result
 },{base64:bytes.toString('base64'),mime})
}
test('P13 compression, target and real JPEG bytes with offline processing',async({page,context})=>{
 await open(page,'target')
 const source=await fixture(page,'image/jpeg',1200,900,true)
 await input(page,source,'photo.jpg','image/jpeg')
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
 await page.getByRole('button',{name:'100 KB',exact:true}).click()
 await page.getByLabel('Gerekirse çözünürlüğü küçült').check()
 await context.setOffline(true);await process(page)
 const out=await download(page)
 expect(out.name).toMatch(/\.jpg$/);expect([...out.bytes.subarray(0,3)]).toEqual([255,216,255]);expect(out.bytes.length).toBeLessThanOrEqual(100000)
 expect(await inspect(page,out.bytes,'image/jpeg')).toMatchObject({width:expect.any(Number),height:expect.any(Number)})
 await expect(page.getByText(/Hedefe ulaşıldı/)).toBeVisible()
 await page.getByLabel('Hedef boyut (KB)').fill('0.001')
 await process(page);await expect(page.getByText(/Hedefe ulaşılamadı/)).toBeVisible()
 await context.setOffline(false)
 page.once('dialog',d=>d.accept());await page.getByRole('navigation').getByRole('button',{name:'Ana sayfa',exact:true}).filter({visible:true}).click();await page.getByRole('button',{name:/^Kartvizit tara Kamerayla/}).click()
 await expect(page.getByRole('button',{name:'Galeriden seç'})).toBeVisible()
})
test('P13 PNG JPEG conversion, background, resize and real dimensions',async({page})=>{
 await open(page,'convert');const source=await fixture(page);await input(page,source)
 await expect(page.getByText(/JPEG şeffaflığı kaldırır/)).toBeVisible()
 await page.getByLabel('Arka plan rengi').fill('#ff0000')
 await page.getByLabel('Çözünürlük',{exact:true}).selectOption('percent')
 await page.getByRole('button',{name:'50%',exact:true}).click()
 await process(page);let out=await download(page);const decoded=await inspect(page,out.bytes,'image/jpeg')
 expect(decoded).toMatchObject({width:320,height:240});expect(decoded.pixel[0]).toBeGreaterThan(230);expect(decoded.pixel[3]).toBe(255)
 await page.getByLabel('Çıktı formatı').selectOption('image/png');await process(page);out=await download(page)
 expect([...out.bytes.subarray(0,4)]).toEqual([137,80,78,71]);expect((await inspect(page,out.bytes,'image/png')).pixel[3]).toBe(0)
})
test('P13 WebP conversion and real output download',async({page})=>{
 await open(page,'convert');await input(page,await fixture(page))
 await page.getByLabel('Çıktı formatı').selectOption('image/webp');await process(page);const out=await download(page)
 expect(out.bytes.toString('ascii',0,4)).toBe('RIFF');expect(out.bytes.toString('ascii',8,12)).toBe('WEBP');expect((await inspect(page,out.bytes,'image/webp')).pixel[3]).toBe(0)
})
test('P13 JPEG PNG conversion validates output signature',async({page})=>{
 await open(page,'convert');await input(page,await fixture(page,'image/jpeg'),'source.jpg','image/jpeg')
 await page.getByLabel('Çıktı formatı').selectOption('image/png');await process(page);const out=await download(page);expect([...out.bytes.subarray(0,4)]).toEqual([137,80,78,71])
})
test('P13 bad file, cancellation, mobile layout and direct SEO entry',async({page})=>{
 await page.goto(root+'fotograf-1-mb/')
 await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://duayenalper.github.io/claudevizit/fotograf-1-mb/')
 await page.getByRole('link',{name:'Aracı aç'}).click()
 await expect(page.getByRole('heading',{name:'Fotoğrafı küçült'})).toBeVisible()
 await page.getByLabel('Görsel dosyası').setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('bad')})
 await expect(page.getByRole('alert')).toBeVisible()
 await input(page,await fixture(page,'image/png',1800,1600,true))
 await page.evaluate(()=>{const original=HTMLCanvasElement.prototype.toBlob;HTMLCanvasElement.prototype.toBlob=function(callback,...args){original.call(this,blob=>setTimeout(()=>callback(blob),1500),...args)}})
 await page.getByRole('button',{name:'Görseli işle'}).click()
 await page.getByRole('button',{name:'İptal',exact:true}).click()
 await expect(page.getByText('İşlem iptal edildi.')).toBeVisible()
 await expect(page.getByTestId('image-result')).toHaveCount(0)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth))
})
test('P13 EXIF orientation respected, output metadata not copied',async({page})=>{
 await open(page,'convert')
 const jpeg=await fixture(page,'image/jpeg',320,160)
 // EXIF orientation 6 (90 degrees clockwise), little-endian TIFF.
 const exif=Buffer.from('ffe1002245786966000049492a0008000000010012010300010000000600000000000000','hex')
 const source=Buffer.concat([jpeg.subarray(0,2),exif,jpeg.subarray(2)])
 await input(page,source,'oriented.jpg','image/jpeg')
 await process(page)
 const out=await download(page)
 expect(await inspect(page,out.bytes,'image/jpeg')).toMatchObject({width:160,height:320})
 expect(out.bytes.includes(Buffer.from('Exif\0\0'))).toBe(false)
 expect(source.includes(Buffer.from('Exif\0\0'))).toBe(true)
})
test('P13 offline tool entry, preview URL cleanup and no archive writes',async({page,context})=>{
 await page.addInitScript(()=>{
  const created=new Set<string>(),released=new Set<string>()
  const create=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL)
  URL.createObjectURL=blob=>{const url=create(blob);created.add(url);return url}
  URL.revokeObjectURL=url=>{released.add(url);revoke(url)}
  Object.assign(window,{p13Urls:{created,released}})
 })
 await page.goto(root);await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
 await context.setOffline(true);await page.goto(root+'?tool=resize')
 await expect(page.getByRole('heading',{name:/Fotoğrafı küçült|Fotoğraf sıkıştır|Fotoğraf boyutlandır|Format değiştir/})).toBeVisible()
 const source=await fixture(page,'image/png',240,180)
 await input(page,source);await process(page)
 const output=page.getByTestId('image-result');expect(await output.getAttribute('data-width')).toBe('120');expect(await output.getAttribute('data-height')).toBe('90')
 const original=await page.getByRole('img',{name:'Kaynak görsel'}).getAttribute('src'),result=await page.getByRole('img',{name:'Çıktı görseli'}).getAttribute('src')
 expect(original).toBeTruthy();expect(result).toBeTruthy()
 const archiveButton=page.getByRole('navigation').getByRole('button',{name:'Kartvizitler',exact:true}).filter({visible:true})
 page.once('dialog',d=>d.dismiss());await archiveButton.click()
 await expect(page.getByTestId('image-result')).toBeVisible()
 page.once('dialog',d=>d.accept());await archiveButton.click()
 await expect(page.getByRole('heading',{name:'Henüz kartvizit yok'})).toBeVisible()
 await page.waitForFunction(([a,b])=>{const urls=(window as unknown as {p13Urls:{released:Set<string>}}).p13Urls;return urls.released.has(a!)&&urls.released.has(b!)},[original,result])
 await context.setOffline(false)
})
test('P13 WebP preview fallback exposes verified real bytes',async({page})=>{
 await open(page,'convert');await input(page,await fixture(page))
 await page.getByLabel('Çıktı formatı').selectOption('image/webp');await process(page)
 const link=page.getByRole('link',{name:'Görseli aç',exact:true})
 const href=await link.getAttribute('href');expect(href).toMatch(/^blob:/)
 const decoded=await page.evaluate(async href=>{
  const blob=await (await fetch(href!)).blob();const bytes=new Uint8Array(await blob.arrayBuffer());const bitmap=await createImageBitmap(blob)
  const result={mime:blob.type,signature:String.fromCharCode(...bytes.slice(0,4)),format:String.fromCharCode(...bytes.slice(8,12)),width:bitmap.width,height:bitmap.height,bytes:blob.size};bitmap.close();return result
 },href)
 expect(decoded).toMatchObject({mime:'image/webp',signature:'RIFF',format:'WEBP',width:640,height:480})
 expect(decoded.bytes).toBeGreaterThan(0)
})
