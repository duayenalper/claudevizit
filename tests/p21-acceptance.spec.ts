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

test('Identity home: create, share, add, search, edit and remove contacts',async({page})=>{
 await page.goto('/claudevizit/cards/?lang=tr')
 await expect(page.getByRole('banner')).toContainText('Duayen Tools')
 await expect(page.getByRole('navigation',{name:'Alt menü'})).toHaveCount(0)
 await page.getByRole('button',{name:'Kartvizit oluştur'}).click()
 const editor=page.getByRole('dialog',{name:'Kartı düzenle'})
 await editor.getByLabel('Ad soyad').fill('Deniz Kaya')
 await editor.getByLabel('Telefon').fill('+905321234567')
 await editor.getByLabel('Şirket').fill('Örnek')
 await editor.getByRole('button',{name:'Kaydet'}).click()
 await expect(page.getByRole('heading',{name:'Deniz Kaya'})).toBeVisible()
 await expect(page.getByText('+905321234567',{exact:true})).toBeVisible()
 await page.reload()
 await expect(page.getByRole('heading',{name:'Deniz Kaya'})).toBeVisible()
 await page.getByRole('button',{name:'QR',exact:true}).click()
 await expect(page.getByAltText('QR',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Geri'}).click()
 await page.getByRole('button',{name:'Ekle',exact:true}).click()
 await expect(page).toHaveURL(/tool=card-scan/)
 await expect(page.getByRole('button',{name:'Fotoğraf tara'})).toBeVisible()
 await page.getByText('Gelişmiş seçenekler',{exact:true}).click()
 await page.getByRole('button',{name:'Claude JSON aktarımı (manuel)'}).click()
 await expect(page.getByText(/Duayen Tools otomatik göndermez/)).toBeVisible()
 await page.getByRole('button',{name:'Elle gir'}).click()
 await page.getByLabel('Ad',{exact:true}).fill('Ece Yılmaz')
 await page.getByLabel('Şirket').fill('Atölye')
 await page.getByRole('button',{name:'Kaydet',exact:true}).click()
 const detail=page.getByRole('dialog',{name:'Ece Yılmaz'})
 await expect(detail).toBeVisible()
 await detail.getByRole('button',{name:'Düzenle'}).click()
 await page.getByLabel('Şirket').fill('Yeni Atölye')
 await page.getByRole('button',{name:'Kaydet',exact:true}).click()
 await expect(detail.getByText('Yeni Atölye')).toBeVisible()
 await detail.getByRole('button',{name:'Kapat'}).click()
 await page.getByRole('searchbox').fill('bulunmaz')
 await expect(page.getByText('Sonuç bulunamadı.')).toBeVisible()
 await page.getByRole('searchbox').fill('ece yilmaz')
 await page.getByRole('button',{name:/Ece Yılmaz/}).click()
 page.once('dialog',d=>d.accept())
 await detail.getByRole('button',{name:'Sil',exact:true}).click()
 await expect(page.getByText('Henüz kartvizit yok')).toBeVisible()
 await page.getByRole('button',{name:'Tema'}).click()
 await expect(page.locator('html')).toHaveAttribute('data-theme',/(light|dark|system)/)
 await page.getByRole('button',{name:'Dil'}).click()
 await expect(page.getByRole('button',{name:'Language'})).toBeVisible()
})

test('Identity photo scan reads locally and saves only after review',async({page})=>{
 await page.goto('/claudevizit/cards/?lang=tr')
 await page.getByRole('button',{name:'Ekle',exact:true}).click()
 await page.getByRole('button',{name:'Fotoğraf tara'}).click()
 const data=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=1420;canvas.height=700
   const ctx=canvas.getContext('2d')!
   ctx.fillStyle='white';ctx.fillRect(0,0,1420,700);ctx.fillStyle='black';ctx.font='bold 64px Arial'
   ctx.fillText('SAMPLE CONTACT',80,130);ctx.font='48px Arial'
   ctx.fillText('EXAMPLE STUDIO',80,240);ctx.fillText('sample@example.com',80,350)
   return canvas.toDataURL('image/png').split(',')[1]
 })
 await page.getByLabel('Kartvizit görseli').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
 await expect(page.getByLabel('E-posta')).toHaveValue('sample@example.com',{timeout:90_000})
 await page.getByLabel('Ad',{exact:true}).fill('Sample Contact')
 await page.getByRole('button',{name:'Kaydet',exact:true}).click()
 await expect(page.getByRole('dialog',{name:'Sample Contact'})).toBeVisible()
 await expect(page.getByRole('dialog').getByText('sample@example.com')).toBeVisible()
 await page.reload()
 await expect(page.getByRole('button',{name:/Sample Contact/})).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth))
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
})

test('Identity review handles company-first cards and retains multiple contact values',async({page})=>{
 await page.goto('/claudevizit/cards/?lang=en')
 await page.getByRole('button',{name:'Add',exact:true}).click()
 await page.getByRole('button',{name:'Scan photo'}).click()
 const data=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1400;c.height=880
  const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,1400,880);ctx.fillStyle='black'
  const lines=['EXAMPLE STUDIO','DENIZ KAYA','PRODUCT MANAGER','+90 532 123 45 67','+90 212 123 45 67','deniz@example.com','office@example.com']
  lines.forEach((v,i)=>{ctx.font=(i===0?'bold 64px':'46px')+' Arial';ctx.fillText(v,60,100+i*105)})
  return c.toDataURL('image/png').split(',')[1]
 })
 await page.getByLabel('Card image').setInputFiles({name:'company-first.png',mimeType:'image/png',buffer:Buffer.from(data,'base64')})
 await expect(page.getByLabel('Name',{exact:true})).toHaveValue(/DEN[Iİ]Z KAYA/,{timeout:90000})
 await expect(page.getByLabel('Company',{exact:true})).toHaveValue('EXAMPLE STUDIO')
 await expect(page.getByLabel('Title',{exact:true})).toHaveValue('PRODUCT MANAGER')
 await expect(page.getByLabel('Phone',{exact:true})).toHaveValue('+905321234567')
 await expect(page.getByLabel('Phone 2',{exact:true})).toHaveValue('+902121234567')
 await expect(page.getByLabel('Email 2',{exact:true})).toHaveValue('office@example.com')
 await expect(page.getByAltText('Card photo')).toBeVisible()
 await expect(page.getByText('Recognized raw text',{exact:true})).toBeVisible()
 await page.getByRole('button',{name:'Save',exact:true}).click()
 const sheet=page.getByRole('dialog',{name:/DEN[Iİ]Z KAYA/})
 await expect(sheet.getByText('office@example.com',{exact:true})).toBeVisible()
 await expect(sheet.getByText('+902121234567',{exact:true})).toBeVisible()
 await sheet.getByRole('button',{name:'Edit',exact:true}).click()
 await page.getByLabel('Phone 2',{exact:true}).fill('+902121234568')
 await page.getByRole('button',{name:'Save',exact:true}).click()
 await expect(sheet.getByText('+902121234568',{exact:true})).toBeVisible()
 await expect(sheet.getByText('deniz@example.com',{exact:true})).toBeVisible()
 await expect(sheet.getByText('office@example.com',{exact:true})).toBeVisible()
})

test('Identity personal card retains multiple phones and emails after reload',async({page})=>{
 await page.goto('/claudevizit/cards/?lang=en')
 await page.getByRole('button',{name:'Create card'}).click()
 const editor=page.getByRole('dialog',{name:'Edit card'})
 await editor.getByLabel('Full name').fill('Synthetic Owner')
 await editor.getByLabel('Phone',{exact:true}).fill('+905321234567')
 await editor.getByRole('button',{name:'+ Add phone',exact:true}).click()
 await editor.getByLabel('Phone 2',{exact:true}).fill('+902121234567')
 await editor.getByLabel('Email',{exact:true}).fill('first@example.com')
 await editor.getByRole('button',{name:'+ Add email',exact:true}).click()
 await editor.getByLabel('Email 2',{exact:true}).fill('second@example.com')
 await editor.getByRole('button',{name:'Save',exact:true}).click()
 await expect(page.getByText('second@example.com',{exact:true})).toBeVisible()
 await expect(page.getByText('+902121234567',{exact:true})).toBeVisible()
 await page.reload()
 await expect(page.getByText('second@example.com',{exact:true})).toBeVisible()
 await expect(page.getByText('+902121234567',{exact:true})).toBeVisible()
})
