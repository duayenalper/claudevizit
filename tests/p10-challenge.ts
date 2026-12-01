import {test,expect} from '@playwright/test'
import {writeFile} from 'node:fs/promises'
import {fold,normalizePhone} from '../src/services/card-contract'
const ids=['border','perspective','shadow','faint','small','dark','rotated90','two-columns'] as const
test('P10 challenge benchmark',async({page})=>{
 test.setTimeout(240000)
 const rows:unknown[]=[],fields=['name','company','title','phones','emails','websites'] as const
 for(const id of ids){
  await page.goto('/claudevizit/');await page.getByRole('navigation').getByRole('button',{name:'Tara',exact:true}).filter({visible:true}).click();await page.getByRole('button',{name:/^Cihazda Tara/}).click()
  const image=Buffer.from(await page.evaluate(id=>{
   const card=document.createElement('canvas');card.width=1100;card.height=560;const c=card.getContext('2d')!
   c.fillStyle=id==='dark'?'#1e293b':id==='faint'?'#ddd':'white';c.fillRect(0,0,1100,560)
   c.fillStyle=id==='dark'?'#f8fafc':id==='faint'?'#b6b6b6':'#151515'
   const lines=['ÇAĞRI ÖRNEK','PRODUCT MANAGER','EXAMPLE TECHNOLOGY','Tel: +1 202 555 0142','sample@example.test','www.example.com']
   lines.forEach((line,i)=>{c.font=(id==='small'?'22px':i===0?'bold 58px':'39px')+' Arial';c.fillText(line,id==='two-columns'&&i>=3?570:60,id==='two-columns'&&i>=3?110+(i-3)*100:90+i*77)})
   if(id==='shadow'){const g=c.createLinearGradient(0,0,1100,0);g.addColorStop(0,'#0000');g.addColorStop(1,'#0008');c.fillStyle=g;c.fillRect(0,0,1100,560)}
   const shot=document.createElement('canvas');shot.width=id==='rotated90'?700:1600;shot.height=id==='rotated90'?1250:1000;const s=shot.getContext('2d')!
   s.fillStyle='#594b40';s.fillRect(0,0,shot.width,shot.height)
   for(let y=0;y<shot.height;y+=26){s.fillStyle=y%52===0?'#675648':'#51453b';s.fillRect(0,y,shot.width,3)}
   if(id==='perspective'){for(let y=0;y<560;y++){const f=y/560;s.drawImage(card,0,y,1100,1,220+100*f,160+y*1.08,1160-240*f,1.2)}}
   else if(id==='rotated90'){s.translate(630,65);s.rotate(Math.PI/2);s.drawImage(card,0,0)}
   else if(id==='border'){s.translate(800,500);s.rotate(.10);s.drawImage(card,-550,-280)}
   else if(id==='small')s.drawImage(card,480,320,660,336)
   else s.drawImage(card,250,220)
   return shot.toDataURL('image/png').split(',')[1]
  },id),'base64')
  await page.getByLabel('Kartvizit görselleri').setInputFiles({name:id+'.png',mimeType:'image/png',buffer:image})
  let crop=false
  if(process.env.P10_ENHANCED==='1'){
   const suggest=page.getByRole('button',{name:'Otomatik kırp',exact:true})
   await suggest.click()
   const apply=page.getByRole('button',{name:'Öneriyi uygula',exact:true})
   if(await apply.waitFor({state:'visible',timeout:4000}).then(()=>true).catch(()=>false)){await apply.click();crop=true}
   if(id==='rotated90'){for(let i=0;i<3;i++)await page.getByRole('button',{name:'Döndür',exact:true}).click()}
   if(id==='two-columns'){await page.getByText('Kırpma ve kontrast',{exact:true}).click();await page.getByLabel('OCR yerleşimi').selectOption('sparse')}
   if(id==='small')await page.getByLabel('Hazırlama profili').selectOption('small')
   if(id==='faint'||id==='shadow')await page.getByLabel('Hazırlama profili').selectOption('contrast')
  }
  await page.getByRole('button',{name:'Taramayı başlat'}).click()
  const editor=page.getByRole('heading',{name:'Kartviziti kontrol et'}),failed=page.locator('.scanner-item [role=alert]')
  await expect(editor.or(failed)).toBeVisible({timeout:100000})
  const metric=await page.evaluate(()=>JSON.parse(localStorage.getItem('claudevizit-scan-metrics-v1')??'[]').at(-1))
  const actual:Record<string,string|string[]>={}
  if(await editor.isVisible()){
   for(const [key,label] of [['name','Tam ad'],['company','Şirket'],['title','Mesleki unvan']])actual[key]=await page.getByLabel(label,{exact:true}).inputValue()
   for(const [key,re] of [['phones',/^Telefon \d+$/],['emails',/^E-posta adresleri \d+$/],['websites',/^Web siteleri \d+$/]] as const)actual[key]=await page.getByRole('textbox',{name:re}).evaluateAll(els=>els.map(e=>(e as HTMLInputElement).value))
  }
  const expected:Record<string,string|string[]>={name:'ÇAĞRI ÖRNEK',company:'EXAMPLE TECHNOLOGY',title:'PRODUCT MANAGER',phones:['+12025550142'],emails:['sample@example.test'],websites:['www.example.com']}
  const normalize=(k:string,v:string|string[]|undefined)=>Array.isArray(v)?v.map(x=>k==='phones'?normalizePhone(x):fold(x)).sort().join('|'):fold(v??'').trim()
  const checks=Object.fromEntries(fields.map(k=>[k,normalize(k,actual[k])===normalize(k,expected[k])]))
  const wrong=fields.filter(k=>!checks[k]&&normalize(k,actual[k])).length,missing=fields.filter(k=>!normalize(k,actual[k])).length
  rows.push({id,checks,crop,wrong,missing,totalMs:metric?.totalMs??null,ocrMs:metric?.ocrMs??null,imageMs:metric?.imageMs??null,lowConfidence:metric?.lowConfidence??null,result:metric?.result??'failed'})
 }
 await writeFile(process.env.P10_CHALLENGE_OUTPUT??'docs/OCR-P10-CHALLENGE.json',JSON.stringify(rows,null,2)+'\n')
})
