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
  await page.getByRole('button',{name:'Arşive dön'}).click()
  await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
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
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button',{name:'P12 Synthetic Upgrade',exact:true})).toBeVisible()
 }finally{await context.setOffline(false);server.closeAllConnections();await new Promise<void>(a=>server.close(()=>a()))}
})
