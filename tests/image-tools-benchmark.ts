import {test,expect} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
test('P13 synthetic image utility benchmarks',async({page})=>{
 test.setTimeout(240000)
 const rows=[]
 for(const spec of [{id:'small',width:320,height:240,mime:'image/png',output:'image/jpeg'},{id:'phone-12mp',width:4000,height:3000,mime:'image/jpeg',output:'image/jpeg'},{id:'large-png',width:2400,height:1800,mime:'image/png',output:'image/webp'},{id:'target',width:1600,height:1200,mime:'image/jpeg',output:'image/jpeg'}]){
  await page.goto('/claudevizit/?tool='+(spec.id==='target'?'target':'compress'))
  const source=Buffer.from(await page.evaluate(spec=>{
   const c=document.createElement('canvas');c.width=spec.width;c.height=spec.height;const ctx=c.getContext('2d')!
   const g=ctx.createLinearGradient(0,0,c.width,c.height);g.addColorStop(0,'#1144ee');g.addColorStop(1,'#ff8822');ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height)
   let seed=17;for(let i=0;i<10000;i++){seed=(Math.imul(seed,1103515245)+12345)>>>0;ctx.fillStyle='rgba('+[seed&255,(seed>>>8)&255,(seed>>>16)&255,.5].join(',')+')';ctx.fillRect(seed%c.width,(seed>>>8)%c.height,20,20)}
   return c.toDataURL(spec.mime,.95).split(',')[1]
  },spec),'base64')
  await page.getByLabel('Görsel dosyası').setInputFiles({name:spec.id+(spec.mime==='image/jpeg'?'.jpg':'.png'),mimeType:spec.mime,buffer:source})
  const metadata=page.getByTestId('image-source');await expect(metadata).toBeVisible()
  const decodeMs=Number(await metadata.getAttribute('data-decode-ms'))
  await page.getByLabel('Çıktı formatı').selectOption(spec.output)
  if(spec.id==='target'){await page.getByRole('button',{name:'100 KB',exact:true}).click();await page.getByLabel('Gerekirse çözünürlüğü küçült').check()}
  await page.getByRole('button',{name:'Görseli işle'}).click()
  const result=page.getByTestId('image-result');await expect(result).toBeVisible({timeout:95000})
  const row={...spec,sourceBytes:source.length,decodeMs,elapsedMs:Number(await result.getAttribute('data-ms')),attempts:Number(await result.getAttribute('data-attempts')),outputBytes:Number(await result.getAttribute('data-bytes')),outputWidth:Number(await result.getAttribute('data-width')),outputHeight:Number(await result.getAttribute('data-height'))}
  expect(row.attempts).toBeLessThanOrEqual(18)
  if(spec.id==='target')expect(row.outputBytes).toBeLessThanOrEqual(100000)
  rows.push(row)
 }
 await writeFile(process.env.P13_IMAGE_OUTPUT??'p13-image-benchmark.json',JSON.stringify(rows,null,2)+'\n')
})
