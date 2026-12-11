import {expect,test} from '@playwright/test'

const root='/claudevizit/'
test('R0 brand, responsive layout, language and privacy smoke',async({page})=>{
 const errors:string[]=[],uploads:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{
  if(!['GET','HEAD','OPTIONS'].includes(r.method())&&
    !r.url().startsWith('blob:')&&!r.url().startsWith('data:'))uploads.push(r.method()+' '+r.url())
 })
 for(const width of [375,768,1440]){
  await page.setViewportSize({width,height:900})
  await page.goto(root+'?lang=en')
  await expect(page).toHaveTitle('Duayen Tools')
  await expect(page.locator('.product-brand-name')).toContainText('Duayen Tools')
  await expect(page.getByText('Powerful everyday tools. Private by design.')).toBeVisible()
  await expect(page.locator('.product-logo')).toBeVisible()
  for(const [route,name] of [['cards','Duayen Cards'],['imagebatch','ImageBatch'],['docprep','DocPrep'],['questionprep','QuestionPrep']]){
   await page.locator('.product-grid a[href="'+root+route+'/"]').click()
   await expect(page.getByRole('banner')).toContainText(name)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
   await page.getByRole('link',{name:'All apps'}).click()
   await expect(page.locator('.product-grid a')).toHaveCount(4)
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
 }
 await page.getByRole('button',{name:'Language'}).click()
 await expect(page.getByText('Günlük işleriniz için güçlü, gizlilik odaklı araçlar.')).toBeVisible()
 await page.getByRole('button',{name:'Tema'}).click()
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
 await page.goto(root+'imagebatch/?lang=en')
 await page.getByRole('button',{name:'Use sample',exact:true}).click()
 await page.getByRole('button',{name:'Start batch'}).click()
 await expect(page.getByText('3/3',{exact:true})).toBeVisible({timeout:60000})
 expect(uploads).toEqual([])
 expect(errors).toEqual([])
})
