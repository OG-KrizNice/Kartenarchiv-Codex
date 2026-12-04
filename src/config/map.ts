const osm = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap-Mitwirkende</a>'

export const minZoom = 8
export const maxZoom = 18
export const sources = {
  dark: {
    name: 'Positrino Dark',
    style: '/style.json',
    attribution: `${osm} · <a href="https://versatiles.org/">VersaTiles</a>`,
  },
  osm: {
    name: 'OpenStreetMap Standard',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: osm,
    maxNativeZoom: 19,
  },
  topo: {
    name: 'OpenTopoMap',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: `${osm}, SRTM · <a href="https://opentopomap.org/about">© OpenTopoMap (CC BY-SA)</a>`,
    maxNativeZoom: 15,
  },
} as const

export type MapSource = keyof typeof sources
export type MapView = { lat: number; lng: number; zoom: number; source: MapSource }

export const defaultHome = { lat: 52.039, lng: 10.140, zoom: minZoom }
export const defaultView: MapView = { ...defaultHome, source: 'dark' }

export function readMapView(value: unknown): MapView {
  const view = value as Partial<MapView> | null
  if (!view || typeof view !== 'object') return defaultView

  const source = view.source === 'topo' || view.source === 'osm' ? view.source : 'dark'
  const lat = view.lat
  const lng = view.lng
  const zoom = view.zoom
  if (typeof lat !== 'number' || !Number.isFinite(lat) || Math.abs(lat) > 85.051129 ||
      typeof lng !== 'number' || !Number.isFinite(lng) || Math.abs(lng) > 180 ||
      typeof zoom !== 'number' || !Number.isInteger(zoom)) {
    return { ...defaultView, source }
  }
  return { lat, lng, zoom: Math.min(maxZoom, Math.max(minZoom, zoom)), source }
}
