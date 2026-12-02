import {test,expect} from '@playwright/test'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,extname} from 'node:path'

test('P12 actual local P11 to P12 service-worker upgrade retains IndexedDB and offline shell',async({page,context})=>{
 test.setTimeout(120000)
 const baseline=process.env.P12_BASELINE_DIST
 if(!baseline)throw new Error('P12_BASELINE_DIST must point to a previously built P11 dist')
 const before=resolve(baseline),after=resolve('dist')
 let active=before
 let revision=0
 const mime:Record<string,string>={'.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.wasm':'application/wasm'}
 const server=createServer(async(req,res)=>{
  const path=new URL(req.url??'/','http://127.0.0.1').pathname
  if(!path.startsWith('/claudevizit/')){res.writeHead(404).end();return}
  const name=path.slice('/claudevizit/'.length)||'index.html'
  const filename=resolve(active,name)
  if(!filename.startsWith(active+'/')){res.writeHead(404).end();return}
  try{let body=await readFile(filename);if(name==='sw.js'&&revision)body=Buffer.concat([body,Buffer.from('\n// P12 synthetic revision '+revision)]);res.writeHead(200,{'Content-Type':mime[extname(filename)]??'application/octet-stream','Cache-Control':'no-store'}).end(body)}catch{res.writeHead(404).end()}
 })
 await new Promise<void>(a=>server.listen(0,'127.0.0.1',a))
 try{
  const address=server.address();if(!address||typeof address==='string')throw new Error('server address')
  const url='http://127.0.0.1:'+address.port+'/claudevizit/'
  await page.goto(url)
  await expect(page.getByRole('heading',{name:'Kartvizitler',exact:true})).toBeVisible()
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller))
  await page.getByRole('button',{name:'Manuel ekle',exact:true}).click()
  await page.getByLabel('Tam ad',{exact:true}).fill('P12 Synthetic Upgrade')
  await page.getByRole('button',{name:'Kaydet',exact:true}).click()
  await expect(page.getByRole('heading',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
  if(process.env.P20_FINAL_UPDATE){
  await page.getByRole('button',{name:'Yeni takip oluştur'}).click()
  await page.getByRole('dialog').getByLabel('Takip başlığı').fill('P20 retained follow-up')
  await page.getByRole('dialog').getByRole('button',{name:'Kaydet',exact:true}).click()
 }
 await page.getByRole('button',{name:'Arşive dön'}).click()
  await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
  if(process.env.P20_FINAL_UPDATE){
   await page.goto(url+'?tool=workflow-web&lang=en')
   await page.getByLabel('Template name').fill('P20 retained template')
   await page.getByRole('button',{name:'Save template',exact:true}).click()
   await expect(page.getByRole('button',{name:'P20 retained template',exact:true})).toBeVisible()
   await page.evaluate(()=>{const raw=JSON.parse(localStorage.getItem('kartvizit-settings')??'{}');raw.language='tr';localStorage.setItem('kartvizit-settings',JSON.stringify(raw))})
   await page.goto(url)
   await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
  }
  active=after
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()})
  await expect(page.getByRole('button',{name:'Güncelle',exact:true})).toBeVisible({timeout:60000})
  await page.getByRole('button',{name:'Güncelle',exact:true}).click()
  await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible({timeout:60000})
  const expected=(await readFile(resolve(after,'index.html'),'utf8')).match(/assets\/index-[^"]+\.js/)?.[0]
  expect(expected).toBeTruthy()
  // P11's historical button may not activate/reload an externally detected waiting worker.
  // If it does not, confirm the waiting worker and activate it on this isolated test origin.
  const autoReload=await page.waitForFunction(expected=>[...document.scripts].some(s=>s.src.includes(expected!)),expected,{timeout:5000}).then(()=>true).catch(()=>false)
  if(!autoReload){
    console.log('P11 update button did not reload; verified waiting worker activation/manual reload fallback')
    await page.evaluate(async()=>{
      const registration=await navigator.serviceWorker.ready
      if(registration.waiting){
        await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('controller change timeout')),15000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timer);resolve()},{once:true});registration.waiting!.postMessage({type:'SKIP_WAITING'})})
      }
    })
    await page.reload()
    await page.waitForFunction(expected=>[...document.scripts].some(s=>s.src.includes(expected!)),expected)
  }
  // P12 UI must correctly activate the next synthetic SW revision and reload itself.
  await page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true}).waitFor()
  const oldTime=await page.evaluate(()=>performance.timeOrigin)
  revision=1
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()})
  await expect(page.getByRole('button',{name:'Güncelle',exact:true})).toBeVisible({timeout:60000})
  await page.getByRole('button',{name:'Güncelle',exact:true}).click()
  await page.waitForFunction(old=>performance.timeOrigin!==old,oldTime,{timeout:30000})
  await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
  if(process.env.P20_FINAL_UPDATE){
   await page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true}).click()
   await expect(page.getByText('P20 retained follow-up',{exact:true})).toBeVisible()
   await page.goto(url+'?tool=workflow-web&lang=en')
   await expect(page.getByRole('button',{name:'P20 retained template',exact:true})).toBeVisible()
   await page.evaluate(()=>{const raw=JSON.parse(localStorage.getItem('kartvizit-settings')??'{}');raw.language='tr';localStorage.setItem('kartvizit-settings',JSON.stringify(raw))})
   await page.goto(url)
   await page.getByRole('navigation').getByRole('button',{name:'Ayarlar',exact:true}).filter({visible:true}).click()
   const pending=page.waitForEvent('download');await page.getByRole('button',{name:/^Yedek oluştur/}).click()
   const backup=await readFile((await(await pending).path())!)
   const data=JSON.parse(backup.toString());expect(data.cards).toHaveLength(1);expect(data.networking.some((r:{kind:string})=>r.kind==='follow')).toBe(true)
   await page.getByLabel('Yedek dosyası').setInputFiles({name:'p20-update.json',mimeType:'application/json',buffer:backup})
   await page.getByRole('button',{name:'Geri yüklemeyi onayla',exact:true}).click()
   await page.getByRole('navigation').getByRole('button',{name:'Kartvizitler',exact:true}).filter({visible:true}).click()
   await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
  }
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
 }finally{await context.setOffline(false);server.closeAllConnections();await new Promise<void>(a=>server.close(()=>a()))}
})
