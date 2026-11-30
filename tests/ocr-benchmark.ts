import {test,expect} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {normalizePhone,fold} from '../src/services/card-contract'
const cases=[
  {id:'turkish',lines:['DENİZ ÖRNEK','GENEL MÜDÜR','ÖRNEK TEKNOLOJİ','deniz@example.test'],name:'DENİZ ÖRNEK',title:'GENEL MÜDÜR',company:'ÖRNEK TEKNOLOJİ',emails:['deniz@example.test']},
  {id:'english',lines:['SAMPLE CONTACT','FOUNDER','EXAMPLE STUDIO','sample@example.test'],name:'SAMPLE CONTACT',title:'FOUNDER',company:'EXAMPLE STUDIO',emails:['sample@example.test']},
  {id:'unicode',lines:['ÇAĞRI ŞAHİN','GENEL MÜDÜR','IŞIK ÖRNEK A.Ş.','cagri@example.test'],name:'ÇAĞRI ŞAHİN',title:'GENEL MÜDÜR',company:'IŞIK ÖRNEK A.Ş.',emails:['cagri@example.test']},
  {id:'phones',lines:['SAMPLE CONTACT','FOUNDER','EXAMPLE STUDIO','Mobile: +1 202 555 0142','Work: +1 202 555 0143'],name:'SAMPLE CONTACT',title:'FOUNDER',company:'EXAMPLE STUDIO',phones:['+12025550142','+12025550143']},
  {id:'emails',lines:['SAMPLE CONTACT','FOUNDER','EXAMPLE STUDIO','one@example.test','two@example.test'],name:'SAMPLE CONTACT',title:'FOUNDER',company:'EXAMPLE STUDIO',emails:['one@example.test','two@example.test']},
  {id:'long-company',lines:['SAMPLE CONTACT','FOUNDER','EXAMPLE INTERNATIONAL TECHNOLOGY STUDIO','sample@example.test'],name:'SAMPLE CONTACT',title:'FOUNDER',company:'EXAMPLE INTERNATIONAL TECHNOLOGY STUDIO',emails:['sample@example.test']},
  {id:'complex-title',lines:['SAMPLE CONTACT','SENIOR PRODUCT DEVELOPMENT MANAGER','EXAMPLE STUDIO','sample@example.test'],name:'SAMPLE CONTACT',title:'SENIOR PRODUCT DEVELOPMENT MANAGER',company:'EXAMPLE STUDIO',emails:['sample@example.test']},
  {id:'international',lines:['SAMPLE CONTACT','FOUNDER','EXAMPLE STUDIO','Office: +44 20 7946 0958'],name:'SAMPLE CONTACT',title:'FOUNDER',company:'EXAMPLE STUDIO',phones:['+442079460958']},
  {id:'two-sided',lines:['SAMPLE CONTACT','FOUNDER','EXAMPLE STUDIO'],back:['sample@example.test','Office: +1 202 555 0142'],name:'SAMPLE CONTACT',title:'FOUNDER',company:'EXAMPLE STUDIO',emails:['sample@example.test'],phones:['+12025550142']},
  ...['low-contrast','small-text','rotated'].map(id=>({id,lines:['SAMPLE CONTACT','FOUNDER','EXAMPLE STUDIO','sample@example.test'],name:'SAMPLE CONTACT',title:'FOUNDER',company:'EXAMPLE STUDIO',emails:['sample@example.test']}))
]
test('synthetic OCR benchmark',async({page})=>{
  test.setTimeout(240000)
  const results:{id:string;checks:Record<string,boolean>;totalMs:number|null;result:string}[]=[]
  const normalize=(s:string)=>fold(s).replace(/\s+/g,' ').trim()
  const equal=(a:string,b:string)=>normalize(a)===normalize(b)
  const setEqual=(a:string[],b:string[],mapping:(s:string)=>string)=>JSON.stringify(a.map(mapping).sort())===JSON.stringify(b.map(mapping).sort())
  for(const sample of cases){
    await page.goto('/claudevizit/')
    await page.getByRole('navigation').getByRole('button',{name:'Tara',exact:true}).filter({visible:true}).click()
    await page.getByRole('button',{name:/^Cihazda Tara/}).click()
    const render=async(lines:string[])=>Buffer.from(await page.evaluate(({lines,id})=>{
      const canvas=document.createElement('canvas');canvas.width=1420;canvas.height=700
      const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,1420,700);ctx.fillStyle=id==='low-contrast'?'#aaa':'#000'
      if(id==='rotated'){ctx.translate(90,0);ctx.rotate(.07)}
      lines.forEach((line,i)=>{ctx.font=(id==='small-text'?'24px':i===0?'bold 70px':'48px')+' Arial';ctx.fillText(line,80,120+i*105)})
      return canvas.toDataURL('image/png').split(',')[1]
    },{lines,id:sample.id}),'base64')
    await page.getByLabel('Kartvizit görselleri').setInputFiles({name:'front.png',mimeType:'image/png',buffer:await render(sample.lines)})
    if('back' in sample&&sample.back)await page.locator('label.file-button input').setInputFiles({name:'back.png',mimeType:'image/png',buffer:await render(sample.back)})
    await page.getByRole('button',{name:'Taramayı başlat'}).click()
    const editor=page.getByRole('heading',{name:'Kartviziti kontrol et'})
    const failed=page.locator('.scanner-item [role=alert]')
    await expect(editor.or(failed)).toBeVisible({timeout:100000})
    const metric=await page.evaluate(()=>JSON.parse(localStorage.getItem('claudevizit-scan-metrics-v1')??'[]').at(-1))
    const checks:Record<string,boolean>={}
    if(await editor.isVisible()){
      checks.name=equal(await page.getByLabel('Tam ad',{exact:true}).inputValue(),sample.name)
      checks.company=equal(await page.getByLabel('Şirket',{exact:true}).inputValue(),sample.company)
      checks.title=equal(await page.getByLabel('Mesleki unvan',{exact:true}).inputValue(),sample.title)
      if('phones' in sample&&sample.phones)checks.phones=setEqual(await page.getByRole('textbox',{name:/^Telefon \d+$/}).evaluateAll(els=>els.map(e=>(e as HTMLInputElement).value)),sample.phones,normalizePhone)
      if('emails' in sample&&sample.emails)checks.emails=setEqual(await page.getByRole('textbox',{name:/^E-posta adresleri \d+$/}).evaluateAll(els=>els.map(e=>(e as HTMLInputElement).value)),sample.emails,normalize)
    }else{
      checks.name=checks.company=checks.title=false
      if('phones' in sample&&sample.phones)checks.phones=false
      if('emails' in sample&&sample.emails)checks.emails=false
    }
    results.push({id:sample.id,checks,totalMs:metric?.totalMs??null,result:metric?.result??'failed'})
  }
  const checks=results.flatMap(r=>Object.values(r.checks))
  const times=results.flatMap(r=>r.totalMs===null?[]:[Number(r.totalMs)]).sort((a,b)=>a-b)
  const report={engine:'tesseract',sampleCount:results.length,fieldMatch:checks.filter(Boolean).length/checks.length,fields:Object.fromEntries(['name','company','title','phones','emails'].map(key=>{const eligible=results.filter(r=>key in r.checks);return [key,{matched:eligible.filter(r=>r.checks[key]).length,total:eligible.length}]})),meanMs:times.reduce((a,b)=>a+b,0)/times.length,medianMs:times.length%2?times[Math.floor(times.length/2)]:(times[times.length/2-1]+times[times.length/2])/2,technicalErrorRate:results.filter(r=>r.result==='failed').length/results.length,results}
  await writeFile(process.env.OCR_BENCHMARK_OUTPUT??'docs/OCR-BENCHMARK-BASELINE.json',JSON.stringify(report,null,2)+'\n')
  console.log(report)
})
