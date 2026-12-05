import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readSharedTheme, resolveThemeMode, restoreSharedThemes, sharedThemeVariables } from '../../src/themes/shared.ts'

const keys = ['background','surface','raised','line','text','muted','primary','focus','error',
  'onPrimary','statusBar','onStatusBar','navigationBar','onNavigationBar']
const palette = (color: string) => Object.fromEntries(keys.map(key => [key, color]))
const fixture = { version: 1, mode: 'system', name: 'Beispiel', palettes: { light: palette('#abcdef'), dark: palette('#112233') } }

test('validiert beide Paletten und erzeugt nur bekannte CSS-Farbwerte', () => {
  const theme = readSharedTheme({ ...fixture, gradients: {
    dark: { angle: 90, stops: [{ color: '#AABBCC', at: 0 }, { color: '#A0B1C2', at: 65 }, { color: '#FFFFFF', at: 100 }] },
  } })
  assert.equal(resolveThemeMode(theme.mode, true), 'dark')
  assert.equal(resolveThemeMode(theme.mode, false), 'light')
  assert.equal((sharedThemeVariables(theme, 'dark') as Record<string, unknown>)['--header-gradient'],
    'linear-gradient(90deg, #aabbcc 0%, #a0b1c2 65%, #ffffff 100%)')
  assert.equal((sharedThemeVariables(theme, 'light') as Record<string, unknown>)['--header-gradient'], '#abcdef')
  assert.throws(() => readSharedTheme({ ...fixture, version: 2 }))
  assert.throws(() => readSharedTheme({ ...fixture, palettes: { ...fixture.palettes, dark: { onPrimary: '#ffffff' } } }))
  assert.throws(() => readSharedTheme({ ...fixture, gradients: { dark: { angle: 90, stops: [
    { color: '#FFFFFF', at: 1 }, { color: '#000000', at: 100 },
  ] } } }))
  assert.throws(() => readSharedTheme({ ...fixture, gradients: { dark: { angle: 90, stops: [
    { color: 'var(--external)', at: 0 }, { color: '#000000', at: 100 },
  ] } } }))
})

test('ein ungültiger gespeicherter Eintrag überschreibt keine gültigen Themes', () => {
  assert.deepEqual(restoreSharedThemes([{ id: 'a', design: { ...fixture, version: 2 } }, { id: 'b', design: fixture },
    { id: 'b', design: { ...fixture, name: 'Nicht übernehmen' } }]).map(entry => [entry.id, entry.design.name]), [['b', 'Beispiel']])
})
