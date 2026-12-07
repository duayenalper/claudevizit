import {expect,test,type Page} from '@playwright/test'

async function themeVars(page:Page){
 return page.evaluate(()=>{
  const s=getComputedStyle(document.documentElement)
  return {
   primary:s.getPropertyValue('--primary').trim(),
   surface:s.getPropertyValue('--surface').trim(),
   headline:s.getPropertyValue('--font-headline-md').trim(),
   theme:document.documentElement.getAttribute('data-theme'),
   colorScheme:s.colorScheme,
  }
 })
}

test('P21 identity hub: one screen card+tools+archive+transfer, theme/lang, legacy studio deep link',async({page})=>{
 await page.goto('/claudevizit/?lang=tr')
 await expect(page.getByRole('banner')).toContainText('Claudevizit')
 await expect(page.getByRole('navigation',{name:'Ana navigasyon'})).toContainText('Kimlik merkezi')
 await expect(page.getByRole('button',{name:'Rehbere Kaydet (.vcf)',exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'Düzenle',exact:true}).first()).toBeVisible()
 await expect(page.getByRole('button',{name:'Tam Ekran QR'})).toBeVisible()
 await expect(page.getByRole('heading',{name:'Hızlı araçlar',exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'Kart Tara',exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'Akıllı QR',exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'E-posta imzası',exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'İçe / Dışa aktar',exact:true}).first()).toBeVisible()
 await expect(page.getByRole('heading',{name:'Toplananlar',exact:true})).toBeVisible()
 await expect(page.getByText(/Veriler cihazınızda kalır/)).toBeVisible()

 await page.getByRole('button',{name:'Düzenle',exact:true}).first().click()
 await expect(page.getByRole('dialog',{name:'Kartı düzenle'})).toBeVisible()
 await expect(page.getByText(/Değişiklikler anında kaydedilir/)).toBeVisible()
 await page.getByRole('dialog',{name:'Kartı düzenle'}).getByRole('button',{name:'Kapat',exact:true}).click()

 await page.getByRole('button',{name:'Kart Tara',exact:true}).click()
 await expect(page).toHaveURL(/tool=card-scan/)
 await expect(page.getByRole('button',{name:'Yerel Hızlı'})).toBeVisible()
 await expect(page.getByRole('button',{name:/Claude AI/})).toBeVisible()
 await page.getByRole('button',{name:/Claude AI/}).click()
 await expect(page.getByText(/Claudevizit otomatik göndermez|Claudevizit never sends/)).toBeVisible()
 await page.getByRole('button',{name:'Geri',exact:true}).click()

 await page.getByRole('button',{name:'İçe / Dışa aktar',exact:true}).first().click()
 await expect(page).toHaveURL(/tool=id-transfer/)
 await expect(page.getByRole('button',{name:'iPhone',exact:true})).toBeVisible()
 await expect(page.getByRole('button',{name:'Android',exact:true})).toBeVisible()
 await expect(page.getByRole('heading',{name:'İçe aktar',exact:true})).toBeVisible()
 await expect(page.getByRole('heading',{name:'Dışa aktar',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Android',exact:true}).click()
 await expect(page.getByText(/Google Kişiler/)).toBeVisible()

 await page.getByRole('button',{name:'Tema'}).click()
 await expect(page.locator('html')).toHaveAttribute('data-theme',/(light|dark|system)/)
 await page.getByRole('button',{name:'Dil'}).click()
 await expect(page.getByRole('navigation',{name:'Main navigation'})).toContainText('Identity hub')
})

test('P21 legacy chrome + studio remain on deep links (home catalog / my-card)',async({page},info)=>{
 await page.goto('/claudevizit/?tool=home&lang=tr')
 await expect(page.getByRole('heading',{name:'Bugün ne yapmak istiyorsunuz?',exact:true})).toBeVisible()

 const light=await themeVars(page)
 expect(light.primary).toMatch(/^#/)
 expect(light.surface).toMatch(/^#/)
 expect(light.headline.length).toBeGreaterThan(0)
 await page.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'))
 const dark=await themeVars(page)
 expect(dark.theme).toBe('dark')
 expect(dark.colorScheme).toBe('dark')
 expect(dark.primary).not.toBe(light.primary)
 await page.evaluate(()=>document.documentElement.setAttribute('data-theme','light'))

 const isMobile=info.project.name==='mobile'
 if(isMobile){
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Alt menü'}).getByRole('button',{name:'Kartvizitim',exact:true})).toBeVisible()
 }else{
  await expect(page.locator('.sidebar')).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Ana menü'}).getByRole('button',{name:'Kartvizitim',exact:true})).toBeVisible()
 }

 await expect(page.locator('.home-bento-hero')).toBeVisible()
 await expect(page.locator('.app-footer')).toContainText('v1.0.0')

 await page.goto('/claudevizit/?tool=my-card&lang=tr')
 await expect(page.getByRole('heading',{name:'Kartvizitim',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Kartvizitimi Oluştur',exact:true}).or(page.getByRole('button',{name:'Yeni kartvizit oluştur',exact:true})).first().click()
 await expect(page.getByRole('tab',{name:'Bilgiler',exact:true})).toBeVisible()
 await expect(page.getByRole('tab',{name:'Gizlilik & Paylaşım',exact:true})).toBeVisible()
 await page.getByRole('tab',{name:'Gizlilik & Paylaşım',exact:true}).click()
 await expect(page.locator('.privacy-group')).toHaveCount(3)
 if(!isMobile)await expect(page.locator('.studio-split')).toBeVisible()
})
