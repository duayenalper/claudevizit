import {test,expect} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
function distance(a:string[],b:string[]){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=0;i<a.length;i++){const next=[i+1];for(let j=0;j<b.length;j++)next.push(Math.min(next[j]+1,row[j+1]+1,row[j]+Number(a[i]!==b[j])));row=next}return row[b.length]}
const normalize=(s:string)=>s.trim().replace(/\s+/g,' ')
const cases=[
 ['tr','Merhaba dünya. Bugün güzel bir gün.'],['en','The quick brown fox jumps over the lazy dog.'],['unicode','Çığ, şüphe, öğüt, İstanbul, üzüm.'],['mixed','Türkçe notlar and English examples.'],['paragraph','First paragraph.\nSecond paragraph.\nThird paragraph.'],['small','Small printed letters are difficult to read.'],['contrast','Low contrast text needs careful review.'],['shadow','A shadow crosses this synthetic document.'],['skew','A slanted page contains printed words.'],['perspective','Perspective changes the shape of the text.'],['dark','Light text on a dark background.'],['columns','Left column.\nRight column.'],['screen','Screen capture: Settings and preferences.'],['notes','Ders notu: Su, hava ve toprak.'],['list','1. Apples\n2. Oranges\n3. Pears'],['table','Item      Quantity\nPencil      12\nPaper      40'],['punctuation','Hello! Is this correct? Yes; it is.'],['numbers','2026 / 12 / 01   42.75   100%'],['serif','A serif typeface on a printed page.'],['page-two','Second page of a sample document.'],['holdout-tr','Özgür düşünce, ölçüm ve doğrulama.'],['holdout-en','Independent sample: local processing only.']
]
test('P14 synthetic document CER/WER, original versus automatic filter',async({page})=>{
 test.setTimeout(600000)
 await page.goto('/claudevizit/?tool=text-ocr&lang=en')
 await expect(page.getByRole('heading',{name:'Extract text from image'})).toBeVisible()
 const results=[]
 for(const [id,expected] of cases){
  const buffer=Buffer.from(await page.evaluate(({id,expected})=>{
   const c=document.createElement('canvas');c.width=1100;c.height=500;const ctx=c.getContext('2d')!
   ctx.fillStyle=id==='dark'?'#222':'white';ctx.fillRect(0,0,c.width,c.height)
   if(id==='shadow'){const g=ctx.createLinearGradient(0,0,c.width,0);g.addColorStop(0,'#777');g.addColorStop(1,'white');ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height)}
   ctx.fillStyle=id==='dark'?'#fff':id==='contrast'?'#aaa':'#222';ctx.font=(id==='small'?'19':'36')+'px '+(id==='serif'?'serif':'Arial')
   if(id==='skew')ctx.rotate(.045);if(id==='perspective')ctx.transform(1,.06,.12,1,0,0)
   expected.split('\n').forEach((line,i)=>ctx.fillText(line,id==='columns'&&i===1?600:60,100+i*65))
   return c.toDataURL().split(',')[1]
  },{id,expected}),'base64')
  await page.getByLabel('Document files').setInputFiles({name:id+'.png',mimeType:'image/png',buffer})
  await expect(page.getByRole('button',{name:'1 · '+id+'.png'})).toBeVisible()
  await page.getByRole('button',{name:'Reset image'}).click()
  for(const filter of ['original','auto']){
   await page.getByLabel('Filter').selectOption(filter)
   const start=Date.now();await page.getByRole('button',{name:'Confirm / preview page'}).click()
   await expect(page.getByRole('status').filter({hasText:'Completed: 1 / 1'})).toBeVisible()
   const prepMs=Date.now()-start,ocrStart=Date.now()
   await page.getByRole('button',{name:'Extract text / rescan'}).click()
   await expect(page.getByRole('button',{name:'Extract text / rescan'})).toBeEnabled({timeout:110000})
   const actual=normalize(await page.getByLabel('Editable text').inputValue()),reference=normalize(expected)
   results.push({id,filter,holdout:id.startsWith('holdout'),cer:distance(Array.from(reference),Array.from(actual))/Array.from(reference).length,wer:distance(reference.split(' '),actual?actual.split(' '):[])/reference.split(' ').length,characters:actual.length,prepMs,ocrMs:Date.now()-ocrStart,totalMs:Date.now()-start,technicalError:await page.getByRole('alert').count()>0})
  }
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Clear session'}).click()
 }
 await writeFile(process.env.P14_DOCUMENT_OUTPUT??'document-benchmark.json',JSON.stringify(results,null,2))
 expect(results.length).toBe(44)
})
test('P14 ordered multipage resource boundary and timing',async({page})=>{
 test.setTimeout(180000)
 await page.goto('/claudevizit/?tool=multi-document&lang=en')
 const buffer=Buffer.from(await page.evaluate(()=>{const c=document.createElement('canvas');c.width=800;c.height=600;const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,800,600);ctx.fillStyle='black';ctx.font='36px Arial';ctx.fillText('Synthetic multipage document',40,100);return c.toDataURL().split(',')[1]}),'base64')
 const results=[]
 for(const count of [1,5,10,20]){
  const start=Date.now();await page.getByLabel('Document files').setInputFiles(Array.from({length:count},(_,i)=>({name:'page-'+(i+1)+'.png',mimeType:'image/png',buffer})))
  await expect(page.getByRole('button',{name:count+' · page-'+count+'.png'})).toBeEnabled()
  const additionMs=Date.now()-start,scanStart=Date.now()
  await page.getByLabel('OCR language').selectOption('eng')
  await page.getByRole('button',{name:'Recognize all pages'}).click()
  await expect(page.getByRole('button',{name:'Recognize all pages'})).toBeEnabled({timeout:120000})
  await expect(page.getByText(count+'/20 pages · '+count+' recognized · 0 failed',{exact:true})).toBeVisible()
  results.push({count,additionMs,recognitionMs:Date.now()-scanStart,sourceBytes:buffer.length*count})
  page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Clear session'}).click()
 }
 await writeFile(process.env.P14_MULTIPAGE_OUTPUT??'document-multipage.json',JSON.stringify(results,null,2))
})
