export type Place = { lat: number; lng: number; label: string }

export async function searchPlaces(query: string, signal: AbortSignal): Promise<Place[]> {
  const params = new URLSearchParams({ q: query, limit: '8', lang: 'de' })
  const response = await fetch('https://geocode.versatiles.org/api?' + params, { signal })
  if (!response.ok) throw new Error('Die Ortssuche ist gerade nicht verfügbar.')
  const { features } = await response.json() as {
    features: { geometry: { coordinates: number[] }; properties: Record<string, string> }[]
  }
  return features.flatMap(({ geometry, properties }) => {
    const [lng, lat] = geometry.coordinates
    const label = [...new Set([
      properties.name || [properties.street, properties.housenumber].filter(Boolean).join(' '),
      properties.city, properties.state, properties.country,
    ].filter(Boolean))].join(', ')
    return label && Number.isFinite(lat) && Math.abs(lat) <= 85.051129 &&
      Number.isFinite(lng) && Math.abs(lng) <= 180 ? [{ lat, lng, label }] : []
  })
}

