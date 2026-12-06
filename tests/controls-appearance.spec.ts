import { expect, test, type Page } from '@playwright/test'

const app = '/claudevizit/'

async function navigate(page: Page, name: string) {
  await page.goto(app + '?tool=home&lang=en')
  await (name==='Settings'?page.getByRole('button',{name,exact:true}).filter({visible:true}).first():page.getByRole('navigation').getByRole('button',{name,exact:true}).filter({visible:true})).click()
}

function colors(page: Page) {
  return page.locator('body').evaluate(body => {
    const style = getComputedStyle(body)
    return { background: style.backgroundColor, text: style.color }
  })
}

test('explicit and system appearances follow the same light and dark palettes', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await navigate(page, 'Settings')
  const theme = page.getByRole('combobox', { name: 'Theme' })

  await theme.selectOption('light')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  const light = await colors(page)
  await theme.selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect.poll(() => colors(page)).not.toEqual(light)
  // Explicit appearance remains selected when the OS preference changes.
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  const dark = await colors(page)

  await theme.selectOption('system')
  await expect.poll(() => colors(page)).toEqual(light)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect.poll(() => colors(page)).toEqual(dark)
})

test('tool and favorite have independent keyboard focus, pointer actions and pressed state', async ({ page, hasTouch }) => {
  await page.goto(app + '?tool=tools&lang=en')
  await page.getByRole('searchbox').fill('500 KB')
  const open = page.getByRole('button', { name: 'Reduce to target size Image tools', exact: true })
  const star = page.getByRole('button', { name: 'Favorite tool: Reduce to target size' })

  await open.focus()
  await page.keyboard.press('Tab')
  await expect(star).toBeFocused()
  expect(await star.evaluate(button => {
    const style = getComputedStyle(button)
    return button.matches(':focus-visible') && (
      (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) ||
      style.boxShadow !== 'none'
    )
  })).toBe(true)
  await page.keyboard.press('Space')
  await expect(star).toHaveAttribute('aria-pressed', 'true')
  if (hasTouch) await star.tap()
  else await star.click()
  await expect(star).toHaveAttribute('aria-pressed', 'false')
  await expect(page).toHaveURL(/tool=tools/)

  if (hasTouch) await open.tap()
  else await open.click()
  await expect(page).toHaveURL(/tool=target/)
})

test('image size presets reflect the actual target, including manual edits', async ({ page }) => {
  await page.goto(app + '?tool=target&lang=en')
  await page.getByRole('button', { name: 'Use sample image' }).click()
  const target = page.getByRole('spinbutton', { name: 'Target size (KB)' })
  const small = page.getByRole('button', { name: '100 KB', exact: true })
  const medium = page.getByRole('button', { name: '500 KB', exact: true })

  await small.click()
  await expect(small).toHaveAttribute('aria-pressed', 'true')
  await medium.click()
  await expect(target).toHaveValue('500')
  await expect(medium).toHaveAttribute('aria-pressed', 'true')
  await expect(small).toHaveAttribute('aria-pressed', 'false')
  await target.fill('480')
  await expect(medium).toHaveAttribute('aria-pressed', 'false')
})

test('reduced motion preserves activation and disabled actions stay inert', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await navigate(page, 'Archive')
  const archive = page.locator('.archive-actions')
  const disabledExport = archive.getByRole('button', { name: 'Export' })
  await expect(disabledExport).toBeDisabled()
  await disabledExport.evaluate(button => (button as HTMLButtonElement).click())
  await expect(page.getByRole('dialog')).toHaveCount(0)

  const scan = archive.getByRole('button', { name: 'Scan a Card' })
  await scan.scrollIntoViewIfNeeded()
  const area = await scan.boundingBox()
  if (!area) throw new Error('Scan action has no visible bounds')
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2)
  await page.mouse.down()
  expect(await scan.evaluate(button => {
    const style = getComputedStyle(button)
    return {
      transform: style.transform,
      scale: style.scale,
      animating: button.getAnimations().some(animation => animation.playState === 'running'),
    }
  })).toEqual({ transform: 'none', scale: 'none', animating: false })
  await page.mouse.up()
  await expect(page.getByRole('button', { name: 'Choose photos' })).toBeVisible()
})
