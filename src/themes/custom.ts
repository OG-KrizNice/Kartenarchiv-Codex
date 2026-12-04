import type { CSSProperties } from 'react'

export const template = {
  background: '#10151e', surface: '#18212e', text: '#f1f5f9', muted: '#bac7d8',
  line: '#526179', raised: '#243143', primary: '#2563eb', focus: '#fbbf24', error: '#fda4af',
}
export type CustomTheme = typeof template

export function isThemeColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

export function themeVariables(colors: CustomTheme): CSSProperties {
  return Object.fromEntries(Object.entries(colors).map(([key, color]) => [`--${key}`, color])) as CSSProperties
}

export function readTheme(value: unknown): CustomTheme {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Das Design muss ein JSON-Objekt sein.')
  const input = value as Record<string, unknown>
  const result = { ...template }
  for (const key of Object.keys(template) as (keyof CustomTheme)[]) {
    if (!Object.hasOwn(input, key)) continue
    const color = input[key]
    if (!isThemeColor(color)) {
      throw new Error(`Ungültiger Farbwert für ${key}. Verwende #RRGGBB.`)
    }
    result[key] = color
  }
  if (!Object.keys(input).some(key => Object.hasOwn(template, key))) throw new Error('Die Datei enthält keine unterstützten Farbwerte.')
  return result
}

export function themeDocument(colors = template) {
  return {
    _anleitung: [
      'Passe die Farben in dieser Datei an. Verwende Hex-Farben im Format #RRGGBB, zum Beispiel #2563EB.',
      'Speichere die Datei als .json und lade sie unter Einstellungen → Design-JSON laden.',
      'Die Texte in _anleitung und _farbwerte sind Hinweise und werden beim Laden ignoriert.',
    ],
    _farbwerte: {
      background: 'Hintergrund der App', surface: 'Karten, Dialoge und Leisten',
      text: 'Haupttext', muted: 'Hinweise und Nebentext', line: 'Rahmen und Trennlinien',
      raised: 'Felder und neutrale Buttons', primary: 'Wichtige Aktionen',
      focus: 'Tastaturfokus', error: 'Fehlertext',
    },
    ...colors,
  }
}
