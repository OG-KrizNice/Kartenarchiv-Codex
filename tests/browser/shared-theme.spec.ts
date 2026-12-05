import { expect, test } from '@playwright/test'

const keys = ['background','surface','raised','line','text','muted','primary','focus','error',
  'onPrimary','statusBar','onStatusBar','navigationBar','onNavigationBar']
const palette = (color: string) => Object.fromEntries(keys.map(key => [key, color]))
const fixture = { version: 1, mode: 'system', name: 'Waldtest', palettes: { light: palette('#abcdef'), dark: palette('#112233') },
  gradients: { dark: { angle: 90, stops: [{ color: '#aabbcc', at: 0 }, { color: '#ffffff', at: 100 }] } },
}

test('gemeinsames Theme importieren, System live wechseln, speichern und entfernen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const app = page.locator('.app')
  const settings = () => page.getByRole('button', { name: /Einstellungen/ }).click()
  const putTheme = (name: string, value: unknown) => page.getByLabel('Design-JSON laden').setInputFiles({
    name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)),
  })
  const background = () => app.evaluate(element => getComputedStyle(element).getPropertyValue('--background').trim())
  const header = () => page.locator('.topbar').evaluate(element => getComputedStyle(element).backgroundImage)
  await settings()
  await putTheme('wald.json', fixture)
  await expect.poll(background).toBe('#112233')
  await expect.poll(header).toContain('90deg')
  await expect(app).toHaveAttribute('data-shared-theme', '')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect.poll(background).toBe('#abcdef')
  await expect.poll(header).toBe('none')
  await page.getByLabel('Darstellungsmodus').selectOption('dark')
  await expect.poll(background).toBe('#112233')
  await putTheme('ungueltig.json', { ...fixture, name: 'Nicht importieren', version: 2 })
  await expect(page.getByRole('status').filter({ hasText: 'Theme-Version' })).toBeVisible()
  await expect.poll(background).toBe('#112233')
  await expect(page.getByRole('option', { name: 'Nicht importieren' })).toHaveCount(0)
  await page.reload()
  await expect.poll(background).toBe('#112233')
  await settings()
  await expect(page.getByLabel('Darstellungsmodus')).toHaveValue('dark')
  await putTheme('zweiter-wald.json', { ...fixture, name: 'Zweiter Wald' })
  await expect.poll(background).toBe('#abcdef')
  await page.getByRole('button', { name: 'Design entfernen: Waldtest' }).click()
  await expect(app).toHaveAttribute('data-shared-theme', '')
  await page.getByRole('button', { name: 'Design entfernen: Zweiter Wald' }).click()
  await expect(app).not.toHaveAttribute('data-shared-theme', '')
  await expect(app).toHaveAttribute('data-theme', 'light')
  await expect(page.getByRole('option', { name: 'Zweiter Wald' })).toHaveCount(0)
  await putTheme('alt.json', { primary: '#813ee3' })
  await expect(app).toHaveAttribute('data-theme','custom')
  await expect(page.getByRole('button', { name: 'Theme Editor' })).toBeVisible()
})
