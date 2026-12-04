import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'

const curl = promisify(execFile)
const cities = [
  { name: 'Hameln', id: 'hameln', lat: 52.1042, lng: 9.3606, color: '#f59e0b' },
  { name: 'Berlin', id: 'berlin', lat: 52.5163, lng: 13.3777, color: '#60a5fa' },
  { name: 'Wolfsburg', id: 'wolfsburg', lat: 52.428978, lng: 10.7889, color: '#34d399' },
]
const id = 'demo-drei-staedte-v1'
const landmarks = {
  hameln: [
    ['Rattenfängerhaus', 52.10421, 9.36063, "Front of Pied Piper's House, Hameln.JPG"],
    ['Hochzeitshaus (Hameln)', 52.104714, 9.356372, 'Hochzeitshaus in Hameln.jpg'], ['Museum Hameln', 52.1041, 9.3585],
    ['Marktkirche St. Nicolai (Hameln)', 52.1039, 9.3565, 'Marktkirche St. Nicolai, Hameln.JPG'],
    ['Münster St. Bonifatius (Hameln)', 52.1014, 9.3548, 'Hameln Münster St. Bonifatius 01.jpg'],
    ['Bürgerhus (Hameln)', 52.1037, 9.3578, 'Hameln Bürgerhus.jpg'], ['Leisthaus', 52.1042, 9.3586],
    ['Theater Hameln', 52.1066, 9.3599], ['Klütturm', 52.101, 9.327],
  ],
  berlin: [
    ['Brandenburger Tor', 52.51639, 13.37778, 'Brandenburg-Gate-Berlin.jpg'],
    ['Reichstagsgebäude', 52.5186, 13.3762], ['Berliner Dom', 52.51917, 13.40111],
    ['Berliner Fernsehturm', 52.52083, 13.40942], ['Siegessäule', 52.5145, 13.3501],
    ['Berliner Hauptbahnhof', 52.525, 13.3694], ['Rotes Rathaus', 52.5186, 13.408],
    ['Checkpoint Charlie', 52.5076, 13.3904], ['Neue Nationalgalerie', 52.506, 13.3678],
  ],
  wolfsburg: [
    ['Phæno', 52.428978, 10.7889, 'Phæno Wolfsburg.jpg'],
    ['Autostadt', 52.4336, 10.7926], ['Schloss Wolfsburg', 52.4396, 10.8025],
    ['Volkswagen Arena', 52.432, 10.8039], ['Kunstmuseum Wolfsburg', 52.419, 10.7858],
    ['Bahnhof Wolfsburg', 52.4292, 10.7863], ['Hallenbad – Kultur am Schachtweg', 52.4234, 10.7805],
    ['Planetarium Wolfsburg', 52.415, 10.783], ['Theater Wolfsburg', 52.4168, 10.7787],
    ['St. Christophorus (Wolfsburg)', 52.421, 10.787],
  ],
}
const agent = 'Mein-Kartenarchiv-Demo/1.0 (Wikimedia Commons attribution; educational sample archive)'
const headers = ['--ssl-revoke-best-effort', '-fsSL', '--max-time', '12', '-A', agent]
const primaryCredits = {
  hameln: ['Bush6984', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  berlin: ['KK nationsonline', 'CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  wolfsburg: ['High Contrast', 'CC BY 3.0 DE', 'https://creativecommons.org/licenses/by/3.0/de/'],
}
async function get(url) {
  const { stdout } = await curl('curl.exe', [...headers, url], { encoding: 'buffer', maxBuffer: 8 * 1024 * 1024 })
  return stdout
}
async function query(params, host = 'commons.wikimedia.org') {
  const url = new URL(`https://${host}/w/api.php`)
  url.search = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', ...params })
  const response = JSON.parse((await get(url.href)).toString())
  if (!response.query) throw new Error(JSON.stringify(response.error))
  return response.query
}
const clean = value => String(value ?? '').replace(/<[^>]*>/g, '').replaceAll('&amp;', '&').trim()

async function photos(city) {
  const entries = landmarks[city.id]
  const cached = previous?.points.filter(point => point.categoryId === city.id + '-fotos')
    .map(point => ({ name: point.name, lat: point.lat, lon: point.lng, credit: point.notes,
      data: previous.images.find(image => image.pointId === point.id)?.blob.data })) ?? []
  if (cached.filter(photo => photo.data).length === 7) return cached
  const wiki = await query({ titles: entries.map(entry => entry[0]).join('|'),
    prop: 'coordinates|pageimages', piprop: 'name', redirects: '1' }, 'de.wikipedia.org')
    .catch(error => { console.warn(city.name, error.message); return { pages: [] } })
  const names = new Map(wiki.pages.map(page => [page.title, page]))
  const redirects = new Map(wiki.redirects?.map(item => [item.from, item.to]))
  const fileKey = name => name.replaceAll('_', ' ').normalize('NFC')
  const candidates = entries.flatMap(([name, lat, lon, file]) => {
    if (cached.some(photo => photo.name === name && photo.data)) return []
    const page = names.get(redirects.get(name) ?? name)
    const image = file ?? page?.pageimage
    if (!image) return []
    const location = file ? undefined : page?.coordinates?.[0]
    return [{ name, lat: location?.lat ?? lat, lon: location?.lon ?? lon, title: `File:${fileKey(image)}` }]
  })
  const metadata = await query({
    titles: candidates.map(p => p.title).join('|'), prop: 'imageinfo', iiprop: 'url|extmetadata|mime', iiurlwidth: '640',
  }).catch(error => { console.warn(city.name, error.message); return { pages: [] } })
  const byTitle = new Map(metadata.pages.map(page => [fileKey(page.title), page.imageinfo?.[0]]))
  const selected = cached.filter(photo => photo.data)
  for (const place of candidates) {
    const info = byTitle.get(place.title)
    if (place.name === entries[0][0]) {
      try {
        const file = entries[0][3].replaceAll(' ', '_')
        const hash = createHash('md5').update(file).digest('hex')
        const bytes = await get(`https://upload.wikimedia.org/wikipedia/commons/${hash[0]}/${hash.slice(0, 2)}/${encodeURIComponent(file)}`)
        if (bytes[0] !== 255 || bytes[1] !== 216) throw new Error('Kein JPEG')
        const [artist, license, licenseUrl] = primaryCredits[city.id]
        selected.push({ ...place, data: bytes.toString('base64'),
          credit: `${artist} · ${license} (${licenseUrl}) · https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)} · Originaldatei` })
        continue
      } catch (error) { console.warn(city.name, error.message) }
    }
    const license = info?.extmetadata?.LicenseShortName?.value
    const artist = clean(info?.extmetadata?.Artist?.value)
    const licenseUrl = info?.extmetadata?.LicenseUrl?.value
    if (!(/^CC BY(?:-SA)? [234]\./.test(license ?? '') && artist && licenseUrl) &&
      !/^(?:CC0|Public domain)/i.test(license ?? '')) continue
    if (info?.mime !== 'image/jpeg') continue
    try {
      const bytes = await get(info.thumburl)
      if (bytes[0] !== 255 || bytes[1] !== 216) throw new Error('Kein JPEG')
      selected.push({ ...place, data: bytes.toString('base64'),
        credit: `${artist || 'Urheber siehe Quelle'} · ${license}${licenseUrl ? ` (${licenseUrl})` : ''} · ${info.descriptionurl} · verkleinerte Vorschau` })
      if (selected.length === 7) break
    } catch (error) {
      console.warn(place.title, error.message)
    }
  }
  for (const [name, lat, lon] of entries) {
    if (selected.length >= 7) break
    if (!selected.some(photo => photo.name === name)) selected.push({ name, lat, lon,
      credit: `Motiv und Standort: https://de.wikipedia.org/wiki/${encodeURIComponent(name.replaceAll(' ', '_'))}` })
  }
  return selected.slice(0, 7)
}

const categories = []
const points = []
const images = []
const createdAt = '2026-12-01T12:00:00.000Z'
const output = process.argv[2] ?? 'Mein-Kartenarchiv-Demo-Drei-Staedte.zip'
const existing = await readFile(output).catch(error => {
  if (error.code !== 'ENOENT') throw error
})
const previous = existing && JSON.parse(strFromU8(unzipSync(existing)['projekt.json']))
if (previous && previous.projectId !== id) throw new Error('Zieldatei ist kein Demoarchiv.')
const sourced = await Promise.all(cities.map(photos))
for (const [i, city] of cities.entries()) {
  const photos = sourced[i]
  for (const [suffix, name, parentId, clustered] of [
    ['', city.name, undefined, false],
    ['-fotos', 'Fotostandorte', city.id, true],
    ['-geometrien', 'Linien und Flächen', city.id, false],
  ]) {
    categories.push({ id: city.id + suffix, name, parentId, clustered, color: city.color, visible: true })
  }
  function add(name, category, tags, description, photo, extra = {}) {
    const pointId = `${city.id}-${points.length + 1}`
    points.push({ id: pointId, categoryId: city.id + category, name: name.slice(0, 120), createdAt,
      lat: photo.lat, lng: photo.lon, description, notes: photo.credit,
      tags: [city.name, 'Demo', ...tags], visible: true, ...extra })
    if (photo.data) images.push({ id: `${pointId}-foto`, pointId, name: `${photo.name}.jpg`, blob: { type: 'image/jpeg', data: photo.data } })
  }
  for (const photo of photos) {
    add(photo.name, '-fotos', ['GPS', 'Fotostandort', 'Wikimedia Commons'],
      'Der Marker zeigt das Motiv oder den zugehörigen Fotostandort. Bildnachweis unter Infos.', photo)
  }
  const vertices = photos.slice(0, 3).map(photo => ({ lat: photo.lat, lng: photo.lon }))
  add('Fotostandorte verbinden', '-geometrien', ['Linie', 'Länge'], 'Beispiellinie zwischen drei Fotoaufnahmen. Keine Wegempfehlung.', photos[0],
    { kind: 'line', vertices })
  for (const [index, photo] of photos.slice(3, 5).entries()) {
    const { lat, lon: lng } = photo
    const d = .00022 + index * .00009
    const square = [{ lat: lat - d, lng: lng - d }, { lat: lat - d, lng: lng + d },
      { lat: lat + d, lng: lng + d }, { lat: lat + d, lng: lng - d }]
    add(`Testfläche ${index + 1}`, '-geometrien', ['Fläche', 'Flächeninhalt'],
      'Frei gezeichnete Testfläche rund um den Fotostandort. Keine amtliche Grenze.', photo,
      { ...square[0], vertices: square })
  }
}
const data = { format: 4, scope: 'project', projectId: id,
  project: { name: 'Demo · Drei Städte', description: 'Hameln, Berlin und Wolfsburg mit je sieben Fotostandorten, einer Linie und zwei Flächen.',
    notes: 'Bildnachweise stehen in den Infos der Einträge. Demo-Flächen und Linien dienen der Funktionsprüfung.', color: '#60a5fa', visible: true },
  home: { lat: cities[0].lat, lng: cities[0].lng, zoom: 16 },
  categories, points, images,
}
await writeFile(output,
  zipSync({ 'projekt.json': strToU8(JSON.stringify(data)) }, { level: 0 }))
console.log(`${points.length} Einträge, ${categories.length} Kategorien, ${images.length} Fotozuordnungen.`)
