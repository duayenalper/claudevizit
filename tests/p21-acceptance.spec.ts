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

test('P21 S12 checklist: tokens, nav, home, chrome, tools, palette, studio, drawer, share hub',async({page},info)=>{
 await page.goto('/claudevizit/?lang=tr')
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
  await expect(page.locator('.sidebar')).toBeHidden()
  await expect(page.getByRole('navigation',{name:'Alt menü'}).getByRole('button',{name:'Kartvizitim',exact:true})).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Alt menü'}).getByRole('button',{name:'Arşiv',exact:true})).toBeVisible()
 }else{
  await expect(page.locator('.sidebar')).toBeVisible()
  await expect(page.locator('.bottom-nav')).toBeHidden()
  await expect(page.getByRole('navigation',{name:'Ana menü'}).getByRole('button',{name:'Kartvizitim',exact:true})).toBeVisible()
  await expect(page.getByRole('navigation',{name:'Ana menü'}).getByRole('button',{name:'Arşiv',exact:true})).toBeVisible()
  await page.setViewportSize({width:900,height:800})
  await expect(page.locator('.sidebar')).toBeVisible()
  await expect(page.locator('.layout')).toHaveAttribute('data-nav',/collapsed|expanded/)
  await page.setViewportSize({width:1280,height:800})
 }

 await expect(page.locator('.home-bento-hero')).toBeVisible()
 await expect(page.locator('.quick-card-widget')).toBeVisible()
 await expect(page.getByRole('button',{name:/Cihazda hazır değil|Çevrimdışı Hazır|Not ready on device|Offline Ready/})).toBeVisible()
 await expect(page.locator('.app-footer')).toBeVisible()
 await expect(page.locator('.app-footer')).toContainText('v1.0.0')

 await page.getByRole('button',{name:'Komut paleti Cmd/Ctrl+K',exact:true}).click()
 await expect(page.getByRole('dialog').getByPlaceholder(/Araç, sayfa|Search tools/)).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(page.locator('dialog.command-palette')).toHaveCount(0)

 await page.getByRole('button',{name:'Paylaş ve yedekle',exact:true}).click()
 const hub=page.getByRole('dialog')
 await expect(hub.getByRole('heading',{name:'Paylaş ve yedekle',exact:true})).toBeVisible()
 await expect(hub.getByText(/Hesap veya bulut yok|No account or cloud/)).toBeVisible()
 await expect(hub.getByText(/hesap oluştur|Giriş yap|Sign in|Create account|Passkey|Google/i)).toHaveCount(0)
 await hub.getByRole('button',{name:'Kapat',exact:true}).click()

 if(isMobile)await page.getByRole('navigation',{name:'Alt menü'}).getByRole('button',{name:'Araçlar',exact:true}).click()
 else await page.getByRole('navigation',{name:'Ana menü'}).getByRole('button',{name:'Araçlar',exact:true}).click()
 await expect(page.getByRole('tablist',{name:'Araç filtreleri'})).toBeVisible()
 await expect(page.getByRole('tab',{name:'Tümü',exact:true})).toHaveAttribute('aria-selected','true')
 await expect(page.getByText(/Standart araçlar|Standard tools|Gelişmiş katalog|Advanced catalog/i)).toHaveCount(0)

 await page.goto('/claudevizit/?lang=tr')
 await page.getByRole('button',{name:'Fotoğraf Küçült Görsel araçları'}).click()
 const drawer=page.locator('dialog.quick-tool-drawer')
 await expect(drawer).toBeVisible()
 await expect(drawer.getByRole('heading',{name:'Fotoğrafı küçült'})).toBeVisible()
 await expect(page).not.toHaveURL(/tool=target/)
 await drawer.getByRole('button',{name:'Kapat',exact:true}).click()
 await expect(drawer).toBeHidden()

 if(isMobile)await page.getByRole('navigation',{name:'Alt menü'}).getByRole('button',{name:'Kartvizitim',exact:true}).click()
 else await page.getByRole('navigation',{name:'Ana menü'}).getByRole('button',{name:'Kartvizitim',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Kartvizitim',exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Kartvizitimi Oluştur',exact:true}).or(page.getByRole('button',{name:'Yeni kartvizit oluştur',exact:true})).first().click()
 await expect(page.getByRole('tab',{name:'Bilgiler',exact:true})).toBeVisible()
 await expect(page.getByRole('tab',{name:'Tasarım',exact:true})).toBeVisible()
 await expect(page.getByRole('tab',{name:'Gizlilik & Paylaşım',exact:true})).toBeVisible()
 await page.getByRole('tab',{name:'Gizlilik & Paylaşım',exact:true}).click()
 await expect(page.locator('.privacy-group')).toHaveCount(3)
 if(!isMobile)await expect(page.locator('.studio-split')).toBeVisible()
})
