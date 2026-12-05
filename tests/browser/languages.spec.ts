import { expect, test } from '@playwright/test'

const labels = {
  de: ['Einstellungen', 'Design', 'Neues Projekt', 'Name', 'Kartenarchiv öffnen', 'Neuer Punkt'],
  en: ['Settings', 'Theme', 'New project', 'Name', 'Open map archive', 'New point'],
  'zh-CN': ['设置', '主题', '新项目', '名称', '打开地图档案', '新点位'],
  hi: ['सेटिंग्स', 'थीम', 'नया प्रोजेक्ट', 'नाम', 'मानचित्र संग्रह खोलें', 'नया बिंदु'],
  es: ['Ajustes', 'Tema', 'Nuevo proyecto', 'Nombre', 'Abrir mapa', 'Nuevo punto'],
  ar: ['الإعدادات', 'المظهر', 'مشروع جديد', 'الاسم', 'فتح أرشيف الخرائط', 'نقطة جديدة'],
  fr: ['Paramètres', 'Thème', 'Nouveau projet', 'Nom', 'Ouvrir la carte', 'Nouveau point'],
  bn: ['সেটিংস', 'থিম', 'নতুন প্রকল্প', 'নাম', 'মানচিত্র আর্কাইভ খুলুন', 'নতুন বিন্দু'],
  pt: ['Configurações', 'Tema', 'Novo projeto', 'Nome', 'Abrir mapa', 'Novo ponto'],
  id: ['Pengaturan', 'Tema', 'Proyek baru', 'Nama', 'Buka arsip peta', 'Titik baru'],
  ru: ['Настройки', 'Тема', 'Новый проект', 'Название', 'Открыть архив карт', 'Новая точка'],
  it: ['Impostazioni', 'Tema', 'Nuovo progetto', 'Nome', 'Apri mappa', 'Nuovo punto'],
} as const

test('localizes real settings, project actions and map tools, with persisted Arabic RTL', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 })
  await page.route(/https:\/\//, route => route.abort())
  await page.goto('/')
  const html = page.locator('html')
  const theme = page.locator('select:has(option[value=blurple])')
  const language = page.locator('select:has(option[value="zh-CN"])')
  const settings = () => page.locator('.footer-settings').click()
  await expect(html).toHaveAttribute('lang', 'de')
  await settings()
  for (const [locale, [settingsName, themeName, newProject, name]] of Object.entries(labels)) {
    await language.selectOption(locale)
    await expect(html).toHaveAttribute('lang', locale)
    await expect(html).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    await expect(page.getByRole('heading', { name: settingsName, exact: true })).toBeVisible()
    await expect(theme.locator('..')).toContainText(themeName)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: newProject, exact: true }).click()
    await expect(page.getByRole('dialog').getByRole('textbox', { name, exact: true })).toBeVisible()
    await page.keyboard.press('Escape')
    await settings()
  }

  await language.selectOption('ar')
  await page.keyboard.press('Escape')
  const [, , newProject, name, openArchive, newPoint] = labels.ar
  await page.getByRole('button', { name: newProject, exact: true }).click()
  await page.getByRole('dialog').getByRole('textbox', { name, exact: true }).fill('اختبار الخرائط')
  await page.getByRole('button', { name: 'حفظ', exact: true }).click()
  await page.getByRole('button', { name: openArchive }).click()
  await expect(page.getByRole('button', { name: newPoint, exact: true })).toBeVisible()
  expect(await page.locator('.map-canvas').evaluate(element => getComputedStyle(element).direction)).toBe('ltr')
  expect(await page.locator('.projects').evaluate(element => getComputedStyle(element).direction)).toBe('rtl')
  await page.reload()
  await expect(html).toHaveAttribute('lang', 'ar')
  await expect(html).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('heading', { name: 'اختبار الخرائط' })).toBeVisible()
})
