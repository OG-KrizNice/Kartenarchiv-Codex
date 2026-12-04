export type Vertex = { lat: number; lng: number }
export type Geometry = { vertices?: Vertex[]; kind?: 'line' }

export function validGeometry(value: unknown, kind?: 'line'): value is Vertex[] {
  if (kind !== 'line') return validArea(value)
  return validVertices(value, 2) && value.every((vertex, index) =>
    index === 0 || vertex.lat !== value[index - 1].lat || vertex.lng !== value[index - 1].lng)
}

function validVertices(value: unknown, minimum: number): value is Vertex[] {
  return Array.isArray(value) && value.length >= minimum && value.length <= 1000 &&
    value.every(v => v && Number.isFinite(v.lat) && Number.isFinite(v.lng) &&
      Math.abs(v.lat) <= 85.051129 && Math.abs(v.lng) <= 180)
}

export function geometryLabel(vertices: Vertex[], kind?: 'line') {
  if (kind !== 'line') return areaLabel(vertices)
  const radians = Math.PI / 180
  let distance = 0
  for (let i = 1; i < vertices.length; i++) {
    const a = vertices[i - 1]
    const b = vertices[i]
    const h = Math.sin((b.lat - a.lat) * radians / 2) ** 2 +
      Math.cos(a.lat * radians) * Math.cos(b.lat * radians) *
      Math.sin((b.lng - a.lng) * radians / 2) ** 2
    distance += 2 * 6371008.8 * Math.asin(Math.sqrt(Math.min(1, h)))
  }
  const inKilometres = distance >= 1000
  return `${(inKilometres ? distance / 1000 : distance).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${inKilometres ? 'km' : 'm'}`
}

export function areaSize(vertices: Vertex[]) {
  const radians = Math.PI / 180
  const sum = vertices.reduce((total, a, i) => {
    const b = vertices[(i + 1) % vertices.length]
    const delta = ((b.lng - a.lng + 540) % 360) - 180
    return total + delta * radians * (Math.sin(a.lat * radians) + Math.sin(b.lat * radians))
  }, 0)
  return Math.abs(sum) * 6371008.8 ** 2 / 2
}

export function validArea(value: unknown): value is Vertex[] {
  return validVertices(value, 3) &&
    new Set(value.map(v => `${v.lat},${v.lng}`)).size === value.length &&
    areaSize(value) > 0.001 && !crossesItself(value)
}

function crossesItself(vertices: Vertex[]) {
  const orientation = (a: Vertex, b: Vertex, c: Vertex) =>
    Math.sign((b.lng - a.lng) * (c.lat - a.lat) - (b.lat - a.lat) * (c.lng - a.lng))
  const overlaps = (a: number, b: number, c: number, d: number) =>
    Math.max(Math.min(a, b), Math.min(c, d)) <= Math.min(Math.max(a, b), Math.max(c, d))
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i]
    const b = vertices[(i + 1) % vertices.length]
    for (let j = i + 2; j < vertices.length; j++) {
      if (i === 0 && j === vertices.length - 1) continue
      const c = vertices[j]
      const d = vertices[(j + 1) % vertices.length]
      if (overlaps(a.lat, b.lat, c.lat, d.lat) && overlaps(a.lng, b.lng, c.lng, d.lng) &&
          orientation(a, b, c) * orientation(a, b, d) <= 0 &&
          orientation(c, d, a) * orientation(c, d, b) <= 0) return true
    }
  }
  return false
}

export function areaLabel(vertices: Vertex[]) {
  const size = areaSize(vertices)
  return size >= 1e6 ? `${(size / 1e6).toLocaleString(undefined, { maximumFractionDigits: 3 })} km²`
    : `${size.toLocaleString(undefined, { maximumFractionDigits: 2 })} m²`
}
