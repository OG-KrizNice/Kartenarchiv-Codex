import { expect, test } from '@playwright/test'

test('Standard-Design folgt dem System und Hell und Dunkel überschreiben es', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const app = page.locator('.app')
  await expect(app).toHaveCSS('background-color', 'rgb(27, 29, 39)')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(app).toHaveCSS('background-color', 'rgb(237, 240, 245)')

  await page.getByRole('button', { name: 'Einstellungen' }).click()
  const design = page.getByRole('combobox', { name: 'Design', exact: true })
  await expect(design).toHaveValue('system')
  await design.selectOption('dark')
  await expect(app).toHaveCSS('background-color', 'rgb(27, 29, 39)')
  await design.selectOption('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(app).toHaveCSS('background-color', 'rgb(237, 240, 245)')
  await design.selectOption('system')
  await expect(app).toHaveCSS('background-color', 'rgb(27, 29, 39)')
})
