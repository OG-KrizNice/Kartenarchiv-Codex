import type { CSSProperties } from 'react'
import { isThemeColor, template } from './custom.ts'

const paletteKeys = [...Object.keys(template) as (keyof typeof template)[],
  'onPrimary', 'statusBar', 'onStatusBar', 'navigationBar', 'onNavigationBar'] as const
const paletteModes = ['light', 'dark'] as const
export const themeModes = ['light', 'dark', 'system'] as const
export type ThemeMode = (typeof themeModes)[number]
type PaletteMode = (typeof paletteModes)[number]
type Palette = Record<(typeof paletteKeys)[number], string>
type Gradient = { angle: number; stops: { color: string; at: number }[] }
export type SharedTheme = {
  version: 1
  name: string
  mode: ThemeMode
  palettes: Record<PaletteMode, Palette>
  gradients?: Partial<Record<PaletteMode, Gradient>>
}
export type ThemeEntry = { id: string; design: SharedTheme }
export const maxThemes = 64

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Das Design muss ein JSON-Objekt sein.')
  return value as Record<string, unknown>
}

export function isSharedTheme(value: unknown) {
  return !!value && typeof value === 'object' && Object.hasOwn(value, 'version')
}

function palette(value: unknown): Palette {
  const values = record(value)
  const result = {} as Palette
  for (const key of paletteKeys) {
    const color = values[key]
    if (!isThemeColor(color)) throw new Error('Ungültige oder fehlende Theme-Farbe: ' + key + '. Erwartet wird #RRGGBB.')
    result[key] = color.toLowerCase()
  }
  return result
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

function gradient(value: unknown): Gradient {
  const { angle, stops } = record(value)
  if (!integer(angle, 0, 359) || !Array.isArray(stops) || stops.length < 2 || stops.length > 5) {
    throw new Error('Der Verlauf benötigt 2 bis 5 Farbstopps und einen Winkel zwischen 0 und 359 Grad.')
  }
  let previous = -1
  const parsed = stops.map(item => {
    const { color, at } = record(item)
    if (!isThemeColor(color) || !integer(at, previous + 1, 100)) throw new Error('Ungültiger Farbstopp.')
    previous = at
    return { color: color.toLowerCase(), at }
  })
  if (parsed[0].at !== 0 || parsed.at(-1)?.at !== 100) throw new Error('Der Verlauf muss bei 0 beginnen und bei 100 enden.')
  return { angle, stops: parsed }
}

export function readSharedTheme(value: unknown, fallbackName = 'Importiertes Design'): SharedTheme {
  const { version, name, mode, palettes, gradients } = record(value)
  if (version !== 1) throw new Error('Diese Theme-Version wird nicht unterstützt.')
  if (mode !== 'light' && mode !== 'dark' && mode !== 'system') throw new Error('Der Darstellungsmodus ist ungültig.')
  const schemes = record(palettes)
  const theme: SharedTheme = {
    version: 1, mode, name: (typeof name === 'string' && name.trim() || fallbackName).slice(0, 60),
    palettes: { light: palette(schemes.light), dark: palette(schemes.dark) },
  }
  if (gradients !== undefined) {
    const source = record(gradients)
    const result: NonNullable<SharedTheme['gradients']> = {}
    for (const scheme of paletteModes) if (Object.hasOwn(source, scheme)) result[scheme] = gradient(source[scheme])
    theme.gradients = result
  }
  return theme
}

export function restoreSharedThemes(value: unknown): ThemeEntry[] {
  if (!Array.isArray(value)) return []
  const entries = new Map<string, ThemeEntry>()
  for (const item of value.slice(0, maxThemes)) {
    try {
      const { id, design } = record(item)
      if (typeof id === 'string' && /^[a-z0-9-]{1,60}$/i.test(id) && !entries.has(id)) {
        entries.set(id, { id, design: readSharedTheme(design) })
      }
    } catch { /* An invalid saved theme must not invalidate unrelated archive settings. */ }
  }
  return [...entries.values()]
}

export function resolveThemeMode(mode: ThemeMode, prefersDark: boolean): PaletteMode {
  return mode === 'system' ? prefersDark ? 'dark' : 'light' : mode
}

export function sharedThemeVariables(design: SharedTheme, mode: PaletteMode): CSSProperties {
  const colors = design.palettes[mode]
  const header = design.gradients?.[mode]
  const headerBackground = header
    ? 'linear-gradient(' + header.angle + 'deg, ' + header.stops.map(stop => stop.color + ' ' + stop.at + '%').join(', ') + ')'
    : colors.surface
  return {
    ...Object.fromEntries(paletteKeys.map(key => ['--' + key, colors[key]])),
    colorScheme: mode, '--header-gradient': headerBackground,
  } as CSSProperties
}
