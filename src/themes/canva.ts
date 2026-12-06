import type { SharedTheme } from './shared.ts'

// Color swatches from Canva's “45 schöne Farbpaletten und Farbkombinationen”.
const swatches = [
  ['canva-01', "Hell & Frisch", '#f98866', '#ff420e', '#80bd9e', '#89da59'],
  ['canva-02', "Gedeckt & Professionell", '#90afc4', '#336b86', '#293133', '#753625'],
  ['canva-03', "Dunkel & Erdig", '#462119', '#693d3e', '#ba5636', '#a53821'],
  ['canva-04', "Frisch & Dramatisch", '#4f5160', '#68829d', '#adbd38', '#598234'],
  ['canva-05', "Kühles Nass", '#013b46', '#08575b', '#66a5ae', '#c4dfe6'],
  ['canva-06', "Wild & Natürlich", '#2f4600', '#476b01', '#a2c523', '#7d4427'],
  ['canva-07', "Blaugrüne Naturtöne", '#021c1d', '#004445', '#2c7973', '#6eb98e'],
  ['canva-08', "Primärfarben mit dem gewissen Twist", '#375e97', '#fb6542', '#ffbb00', '#3f681c'],
  ['canva-09', "Hübsch & Erfrischend", '#98dcc7', '#5bc8ab', '#e7d72a', '#f28d9f'],
  ['canva-10', "Verspieltes Grün", '#314850', '#86ab41', '#33675b', '#7ca3a0'],
  ['canva-11', "Frisch voller Energie", '#4cb5f6', '#b7b7b5', '#33675b', '#b4c100'],
  ['canva-12', "Surf & Turf", '#f3cc6f', '#de7a22', '#20948b', '#6ab187'],
  ['canva-13', "Herbstfarben", '#8d220e', '#1e434c', '#9a4f0e', '#c99e11'],
  ['canva-14', "Eisblau & Grau", '#f1f1f1', '#bcbabf', '#a2d6e3', '#1995ad'],
  ['canva-15', "Beerenschmaus", '#9a9eaa', '#5d535e', '#ec96a3', '#dfe166'],
  ['canva-16', "Tag & Nacht", '#001a27', '#063851', '#f0810e', '#e5df43'],
  ['canva-17', "Sonnenuntergang & Dämmerung", '#373238', '#2d4162', '#73605a', '#d09583'],
  ['canva-18', "Aktiv & Knackig", '#0f1b07', '#ffffff', '#5c8319', '#c6d266'],
  ['canva-19', "Zeitlos & Nautisch", '#00293b', '#1f656d', '#f1f3ce', '#f52a01'],
  ['canva-20', "Frischer Garten", '#ee6940', '#f69453', '#fcfdff', '#739f3d'],
  ['canva-21', "Beerenblau", '#1e1e26', '#273655', '#4d648d', '#d1e1fa'],
  ['canva-22', "Limonade", '#f60025', '#f7efe2', '#f15c00', '#f9a602'],
  ['canva-23', "Entspannung & Wellness", '#a2be95', '#e1dfa2', '#92a9c8', '#ec5751'],
  ['canva-24', "Tropisch", '#4897d9', '#fedb5b', '#fa6d59', '#f8a056'],
  ['canva-25', "Gewürzpalette", '#af4424', '#662e1d', '#ebdcb1', '#c9a66c'],
  ['canva-26', "Zuckersüßes Pastell", '#c1e1dc', '#ffcdac', '#ffeb94', '#fcd475'],
  ['canva-27', "Apfelbaum", '#f5ec6b', '#bbcf4a', '#e63f0b', '#a21f0d'],
  ['canva-28', "Einladende Tee-Party", '#eae2d7', '#d5c4aa', '#867666', '#e1b80e'],
  ['canva-29', "Winterliches Rot", '#a00115', '#d72d16', '#f0efea', '#c1b2b5'],
  ['canva-30', "Schokolade & Toffee", '#301c28', '#523633', '#b7452b', '#ddc5a1'],
  ['canva-31', "Moderne Tradition", '#000b29', '#d70127', '#f9f5f2', '#eeb83e'],
  ['canva-32', "Sonnengeküsst", '#d14136', '#eb893e', '#eab581', '#795a46'],
  ['canva-33', "Street Art & Bonbons", '#f57d49', '#e1305a', '#feec5c', '#008dcb'],
  ['canva-34', "Klassisch & Zeitlos", '#16243e', '#002c53', '#efb509', '#cc7212'],
  ['canva-35', "Nachtleben", '#00cff9', '#ff0038', '#ffce39', '#02050a'],
  ['canva-36', "Arktischer Sonnenaufgang", '#ffccbb', '#6fb5bf', '#006c83', '#e2e8e4'],
  ['canva-37', "Mediterraner Nachmittag", '#8c0003', '#c8000a', '#e8a635', '#e1c498'],
  ['canva-38', "Schick & Modern", '#2f2e33', '#d5d6d1', '#ffffff', '#3a5099'],
  ['canva-39', "Mehr als Schwarzweiß", '#31a1ac', '#ae1c1c', '#f0effd', '#2f2f27'],
  ['canva-40', "Herbstlich & Neutral", '#d45447', '#ffa578', '#faf9ff', '#8a6e6a'],
  ['canva-41', "Poolparty-Farben", '#344d90', '#5bc5ef', '#ffb846', '#e7552c'],
  ['canva-42', "Klassisch Metallisch", '#080705', '#efefef', '#d2b281', '#5a4d45'],
  ['canva-43', "Subtil & Vielseitig", '#5f978e', '#c0dcce', '#e05858', '#d5c9b1'],
  ['canva-44', "Schattig & Dramatisch", '#262f34', '#f34b4a', '#f1d3bb', '#615049'],
  ['canva-45', "Dunkel & Stilsicher", '#42313b', '#6d2d2d', '#9f4636', '#f1dcc9'],
] as const

export type CanvaThemeId = (typeof swatches)[number][0]

function mix(color: string, base: string, amount: number) {
  const component = (hex: string, offset: number) => Number.parseInt(hex.slice(offset, offset + 2), 16)
  return '#' + [1, 3, 5].map(offset =>
    Math.round(component(color, offset) * amount + component(base, offset) * (1 - amount))
      .toString(16).padStart(2, '0')).join('')
}

function luminance(color: string) {
  const rgb = [1, 3, 5].map(offset => {
    const value = Number.parseInt(color.slice(offset, offset + 2), 16) / 255
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
  })
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]
}

function contrast(a: string, b: string) {
  const first = luminance(a) + .05
  const second = luminance(b) + .05
  return Math.max(first, second) / Math.min(first, second)
}

function readable(color: string, toward: string, against: string[], ratio: number) {
  for (let amount = 1; amount > 0; amount -= .05) {
    const candidate = mix(color, toward, amount)
    if (against.every(background => contrast(candidate, background) >= ratio)) return candidate
  }
  return toward
}

function palette(colors: string[], mode: 'light' | 'dark'): SharedTheme['palettes']['light'] {
  const dark = mode === 'dark'
  const base = dark ? '#121318' : '#ffffff'
  const foreground = dark ? '#ffffff' : '#000000'
  const ordered = [...colors].sort((a, b) => luminance(a) - luminance(b))
  const tint = dark ? ordered[1] : ordered[3]
  const background = mix(tint, base, dark ? .20 : .23)
  const surface = mix(tint, base, dark ? .27 : .08)
  const raised = mix(colors[0], base, dark ? .25 : .16)
  const statusBar = mix(colors[1], base, dark ? .24 : .13)
  const navigationBar = mix(colors[2], base, dark ? .26 : .16)
  const surfaces = [background, surface, raised, statusBar, navigationBar]
  const primary = readable(colors[1], foreground, surfaces, 4.5)
  return {
    background, surface, raised, primary, statusBar, navigationBar,
    text: readable(ordered[dark ? 3 : 0], foreground, surfaces, 7),
    muted: readable(colors[2], foreground, surfaces, 4.5),
    line: readable(colors[3], foreground, surfaces, 3),
    focus: readable(colors[0], foreground, surfaces, 3),
    error: readable(dark ? '#ff9ba7' : '#a51d35', foreground, surfaces, 4.5),
    onPrimary: contrast(primary, '#000000') >= contrast(primary, '#ffffff') ? '#000000' : '#ffffff',
    onStatusBar: readable(colors[0], foreground, [statusBar], 4.5),
    onNavigationBar: readable(colors[3], foreground, [navigationBar], 4.5),
  }
}

export const canvaThemes = new Map<CanvaThemeId, SharedTheme>(swatches.map(([id, name, ...colors]) => [
  id, { version: 1, name, mode: 'system', palettes: { light: palette(colors, 'light'), dark: palette(colors, 'dark') } },
]))

export function isCanvaThemeId(value: unknown): value is CanvaThemeId {
  return typeof value === 'string' && canvaThemes.has(value as CanvaThemeId)
}
