import {test,expect} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {normalizePhone} from '../src/services/card-contract'

const cases=[
 {id:'spaced-mail',lines:['SELİN YILMAZ','ENGINEER','NOVA STUDIO','Email: selin @ example.test','Phone: +44 20 7946 0123'],emails:['selin@example.test'],phones:['+442079460123']},
 {id:'international',lines:['ELIF DEMIR','FOUNDER','ACME GROUP','E: elif@example.test','M: +49 30 12345678'],emails:['elif@example.test'],phones:['+493012345678']},
 {id:'reference-not-phone',lines:['MERT KAYA','MANAGER','DELTA STUDIO','Ref: 123456789012345','E: mert@example.test'],emails:['mert@example.test'],phones:[]},
 {id:'two-contacts',lines:['AYSE KOC','DIRECTOR','MINT STUDIO','E: ayse@example.test','E: office@example.test','T: +1 202 555 0108'],emails:['ayse@example.test','office@example.test'],phones:['+12025550108']},
]
test('P12 independent contact OCR and browser timing',async({page})=>{
 test.setTimeout(240000)
 const rows=[]
 for(const sample of cases){
  const start=Date.now()
  await page.goto('/claudevizit/')
  await expect(page.getByRole('heading',{name:'Kartvizitler',exact:true})).toBeVisible()
  const openingMs=Date.now()-start,routeStart=Date.now()
  await page.getByRole('navigation').getByRole('button',{name:'Tara',exact:true}).filter({visible:true}).click()
  await page.getByRole('button',{name:'Cihazda Tara',exact:true}).click()
  const routeMs=Date.now()-routeStart
  const image=Buffer.from(await page.evaluate(lines=>{
   const c=document.createElement('canvas');c.width=1600;c.height=900
   const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#141414'
   lines.forEach((line,i)=>{ctx.font=(i===0?'bold 62px':'44px')+' Arial';ctx.fillText(line,80,100+i*125)})
   return c.toDataURL('image/png').split(',')[1]
  },sample.lines),'base64')
  await page.getByLabel('Kartvizit görselleri').setInputFiles({name:'holdout.png',mimeType:'image/png',buffer:image})
  await page.getByRole('button',{name:'Taramayı başlat'}).click()
  const editor=page.getByRole('heading',{name:'Kartviziti kontrol et'})
  await expect(editor).toBeVisible({timeout:100000})
  const phones=(await page.getByRole('textbox',{name:/^Telefon \d+$/}).evaluateAll(els=>els.map(e=>(e as HTMLInputElement).value))).map(normalizePhone)
  const emails=(await page.getByRole('textbox',{name:/^E-posta adresleri \d+$/}).evaluateAll(els=>els.map(e=>(e as HTMLInputElement).value))).map(x=>x.toLowerCase())
  const compare=(actual:string[],expected:string[])=>({correct:expected.filter(x=>actual.includes(x)).length,falsePositive:actual.filter(x=>!expected.includes(x)).length,missing:expected.filter(x=>!actual.includes(x)).length})
  const metric=await page.evaluate(()=>JSON.parse(localStorage.getItem('claudevizit-scan-metrics-v1')??'[]').at(-1))
  rows.push({id:sample.id,emails:compare(emails,sample.emails),phones:compare(phones,sample.phones),openingMs,routeMs,totalMs:metric?.totalMs,prepareMs:metric?.prepareMs,imageMs:metric?.imageMs,ocrMs:metric?.ocrMs})
 }
 await writeFile(process.env.P12_HOLDOUT_OUTPUT??'p12-holdout-report.json',JSON.stringify(rows,null,2)+'\n')
})
