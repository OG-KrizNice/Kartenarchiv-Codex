import { decryptArchive, encryptArchive, isEncrypted } from './encryption.ts'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { database, openProject, ProjectDatabase } from '../../core/database/index.ts'
import type { HomePosition } from '../../core/database/index.ts'
import { minZoom, maxZoom } from '../../config/map.ts'
import { projects } from '../projects/index.ts'
import type { Category, Point, PointImage } from '../../core/contracts/point.ts'
import type { Project, ProjectFields } from '../../core/contracts/project.ts'
import { validGeometry } from '../../core/contracts/area.ts'

const limit = 64 * 1024 * 1024
const mediaTypes = new Set(['image/png','image/jpeg','image/webp','image/gif','image/svg+xml'])
type Media = { type: string; data: string }
type Backup = {
  format: 1 | 3 | 4
  projectId?: string
  archived?: boolean
  scope?: 'category' | 'project'
  project: ProjectFields
  categories: (Omit<Category, 'icon'> & { icon?: Media })[]
  points: Point[]
  images: (Omit<PointImage, 'blob'> & { blob: Media })[]
  home?: HomePosition
}

async function encode(blob: Blob): Promise<Media> {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.readAsDataURL(blob)
  })
  return { type: blob.type, data }
}

function decode(media: Media, icon = false) {
  const types = icon ? mediaTypes : new Set(['image/png', 'image/jpeg', 'image/webp'])
  if (!media || !types.has(media.type) || typeof media.data !== 'string') throw new Error('Ungültiges Bild im Projektarchiv.')
  return new Blob([Uint8Array.from(atob(media.data), letter => letter.charCodeAt(0))], { type: media.type })
}

async function snapshot(id: string, categoryId?: string) {
  const project = await database.projects.get(id)
  if (!project) throw new Error('Projekt nicht gefunden.')
  const { name, description, notes, color, visible } = project
  const db = await openProject(id)
  const [allCategories, allPoints, allImages, preferences] = await db.transaction('r',
    [db.categories, db.points, db.pointImages, db.preferences], () =>
      Promise.all([db.categories.toArray(), db.points.toArray(), db.pointImages.toArray(), db.preferences.get('home')]))
  let categories = allCategories
  let points = allPoints
  let images = allImages
  if (categoryId !== undefined) {
    const category = categories.find(item => item.id === categoryId)
    if (!category) throw new Error('Kategorie nicht gefunden.')
    const ids = new Set([categoryId])
    let previousSize = 0
    while (previousSize !== ids.size) {
      previousSize = ids.size
      for (const item of categories) if (item.parentId && ids.has(item.parentId)) ids.add(item.id)
    }
    categories = categories.filter(item => ids.has(item.id))
      .map(item => item.id === categoryId ? { ...item, parentId: undefined } : item)
    points = points.filter(point => ids.has(point.categoryId))
    const pointIds = new Set(points.map(point => point.id))
    images = images.filter(image => pointIds.has(image.pointId))
  }
  const data: Backup = {
    home: categoryId === undefined ? preferences?.home : undefined,
    format: points.some(point => point.kind === 'line') ? 4 : points.some(point => point.vertices) ? 3 : 1,
    projectId: id, scope: categoryId === undefined ? 'project' : 'category', archived: project.archived, project: { name, description: categoryId ? '' : description, notes: categoryId ? '' : notes, color, visible: categoryId ? true : visible }, points,
    categories: await Promise.all(categories.map(async ({ icon, ...category }) => ({
      ...category, icon: icon ? await encode(icon) : undefined,
    }))),
    images: await Promise.all(images.map(async ({ blob, ...image }) => ({ ...image, blob: await encode(blob) }))),
  }
  return data
}

export async function exportProject(id: string, categoryId?: string, password?: string) {
  const data = await snapshot(id, categoryId)
  await download(data, categoryId === undefined ? data.project.name : data.categories.find(category => category.id === categoryId)?.name ?? data.project.name, password)
}

export async function exportAllProjects(password?: string) {
  const list = await projects.list()
  const snapshots = []
  for (const project of list) snapshots.push(await snapshot(project.id))
  await download({ format: 2, projects: snapshots }, 'Mein-Kartenarchiv-alle-Projekte', password)
}

async function download(data: Backup | { format: 2; projects: Backup[] }, exportName: string, password?: string) {
  const bytes = strToU8(JSON.stringify(data))
  if (bytes.length > limit) throw new Error('Dieses Projekt überschreitet das ZIP-Limit von 64 MB.')
  const zip = zipSync({ 'projekt.json': bytes }, { level: 0 })
  const link = document.createElement('a')
  link.download = password ? 'Mein-Kartenarchiv-geschuetzt.mka' : exportName.replace(/[^\p{L}\p{N} -]/gu, '_') + '.zip'
  const output = password ? await encryptArchive(zip, password) : new Uint8Array(zip)
  link.href = URL.createObjectURL(new Blob([output], { type: password ? 'application/octet-stream' : 'application/zip' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

export async function archiveNeedsPassword(file: File) {
  return isEncrypted(new Uint8Array(await file.slice(0, 8).arrayBuffer()))
}

async function readArchive(file: File, password?: string) {
  if (file.size > limit + 2048) throw new Error('Die ZIP-Datei ist zu groß.')
  const input = new Uint8Array(await file.arrayBuffer())
  const zip = isEncrypted(input) ? await decryptArchive(input, password) : input
  const files = unzipSync(zip, {
    filter: entry => entry.name === 'projekt.json' && entry.originalSize <= limit && entry.compression === 0,
  })
  const bytes = files['projekt.json']
  if (!bytes || bytes.length > limit) throw new Error('Kein unterstütztes Projekt-ZIP.')
  const raw = JSON.parse(strFromU8(bytes)) as { format?: number; scope?: string; projects?: unknown[] } | null
  return { raw, bytes }
}

export async function inspectArchive(file: File, password?: string) {
  const { raw } = await readArchive(file, password)
  if (raw?.scope === 'category') return 'category'
  if (raw?.format === 2 || raw?.scope === 'project') return 'project'
  const legacy = raw as Backup | null
  return legacy?.format === 1 && Array.isArray(legacy.categories) && legacy.categories.length === 1
    ? 'choose' : 'project'
}

export async function importCategory(file: File, projectId: string, password?: string) {
  const { raw, bytes } = await readArchive(file, password)
  const data = await validate(raw, bytes)
  const roots = data.categories.filter(category => !category.parentId)
  if (roots.length !== 1 || data.points.some(point => !point.categoryId)) {
    throw new Error('Wähle ein ZIP mit genau einer Kategorie und ihren Punkten.')
  }
  return navigator.locks.request('kartenarchiv-zip-import', async () => {
    const db = await openProject(projectId)
    await addMissing(db, { ...data, id: projectId, home: undefined })
    return roots[0].name
  })
}

export async function importProjects(file: File, password?: string) {
  const { raw, bytes } = await readArchive(file, password)
  if (raw?.scope === 'category') throw new Error('Öffne das Zielprojekt und wähle „Kategorie importieren“.')
  const entries = raw?.format === 2 ? raw.projects : [raw]
  if (!Array.isArray(entries)) throw new Error('Ungültiges Gesamtarchiv.')
  const validated = await Promise.all(entries.map(entry => validate(entry, bytes)))
  return navigator.locks.request('kartenarchiv-zip-import', async () => {
    const imported: Project[] = []
    for (const entry of validated) imported.push(await merge(entry))
    return imported
  })
}

async function validate(entry: unknown, bytes: Uint8Array) {
  const data = entry as Backup
  const strings = (...values: unknown[]) => values.every(value => typeof value === 'string')
  if ((data?.format !== 1 && data?.format !== 3 && data?.format !== 4) || !data.project || !strings(data.project.name, data.project.description, data.project.notes, data.project.color) ||
      typeof data.project.visible !== 'boolean' || !Array.isArray(data.categories) || !Array.isArray(data.points) || !Array.isArray(data.images)) {
    throw new Error('Ungültige Projektdaten.')
  }
  const categoryIds = new Map<string, string>()
  const pointIds = new Map<string, string>()
  const categories = data.categories.map(category => {
    if (!category || !strings(category.id, category.name) || !category.id || !category.name.trim() ||
        categoryIds.has(category.id) || (category.color !== undefined && !/^#[0-9a-f]{6}$/i.test(category.color))) {
      throw new Error('Ungültige Kategorie im Archiv.')
    }
    const id = category.id
    categoryIds.set(category.id, id)
    return { id, name: category.name, color: category.color, clustered: category.clustered === true, visible: category.visible !== false,
      parentId: category.parentId,
      order: Number.isSafeInteger(category.order) && (category.order ?? -1) >= 0 ? category.order : undefined,
      icon: category.icon ? decode(category.icon, true) : undefined }
  })
  const tree = new Map(categories.map(category => [category.id, category.parentId]))
  for (const category of categories) {
    const seen = new Set([category.id])
    let parent = category.parentId
    while (parent !== undefined) {
      if (typeof parent !== 'string' || seen.has(parent) || !tree.has(parent)) throw new Error('Ungültige Kategoriehierarchie.')
      seen.add(parent)
      parent = tree.get(parent)
    }
  }
  const points = data.points.map(point => {
    if (!point || !strings(point.id, point.name, point.description, point.notes, point.categoryId, point.createdAt) ||
        !point.id || !point.name.trim() || pointIds.has(point.id) ||
        !Array.isArray(point.tags) || !strings(...point.tags) ||
        !Number.isFinite(point.lat) || Math.abs(point.lat) > 90 || !Number.isFinite(point.lng) || Math.abs(point.lng) > 180 ||
        (point.categoryId && !categoryIds.has(point.categoryId))) throw new Error('Ungültiger Punkt im Archiv.')
    const id = point.id
    pointIds.set(point.id, id)
    return { id, categoryId: categoryIds.get(point.categoryId) ?? '', name: point.name,
      description: point.description, notes: point.notes, tags: point.tags, visible: point.visible !== false,
      lat: point.lat, lng: point.lng, createdAt: point.createdAt,
      ...(point.vertices === undefined && point.kind === undefined ? {} : {
        vertices: checkedVertices(point.vertices, point.kind), kind: point.kind,
      }) }
  })
  const imageIds = new Set<string>()
  const images = data.images.map(image => {
    const pointId = pointIds.get(image?.pointId)
    if (!pointId || !strings(image.name, image.id) || !image.id || imageIds.has(image.id)) {
      throw new Error('Ungültige Bildzuordnung im Archiv.')
    }
    imageIds.add(image.id)
    return { id: image.id, pointId, name: image.name, blob: decode(image.blob) }
  })
  const { name, color, visible, notes, description } = data.project
  const fields = { name, color, visible, notes, description }
  if (!name.trim() || name.trim().length > 120 || description.length > 1000 ||
      notes.length > 4000 || !/^#[0-9a-f]{6}$/i.test(color)) throw new Error('Ungültige Projektangaben.')
  const originalId = data.projectId ?? data.categories[0]?.projectId ?? data.points[0]?.projectId
  if (originalId !== undefined && (typeof originalId !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(originalId))) {
    throw new Error('Ungültige Projekt-ID.')
  }
  // Old empty archives lack an origin ID. Match repeated imports of the same file.
  const hash = originalId ? '' : [...new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes)))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('')
  const home = data.scope === 'category' ? undefined : data.home
  if (home !== undefined && (!home || !Number.isFinite(home.lat) || Math.abs(home.lat) > 85.051129 ||
      !Number.isFinite(home.lng) || Math.abs(home.lng) > 180 || !Number.isInteger(home.zoom) ||
      home.zoom < minZoom || home.zoom > maxZoom)) throw new Error('Ungültige Home-Position im Archiv.')
  return { id: originalId ?? `zip-${hash}`, fields, categories, points, images, home, archived: data.archived === true }
}

type Validated = Awaited<ReturnType<typeof validate>>

async function addMissing(db: ProjectDatabase, { id, categories, points, images, home }: Validated) {
  await db.transaction('rw', [db.categories, db.points, db.pointImages, db.preferences], async () => {
    const existing = await db.categories.toArray()
    const knownCategories = new Set(existing.map(item => item.id))
    const additions = categories.filter(category => !knownCategories.has(category.id))
    const hierarchy = new Map([...existing, ...additions].map(item => [item.id, item.parentId]))
    for (const item of additions) {
      const seen = new Set([item.id])
      let parent = item.parentId
      while (parent) {
        if (seen.has(parent) || !hierarchy.has(parent)) throw new Error('Ungültige Kategoriehierarchie im Zielprojekt.')
        seen.add(parent)
        parent = hierarchy.get(parent)
      }
    }
    const knownPoints = new Set(await db.points.toCollection().primaryKeys())
    const knownImages = new Set(await db.pointImages.toCollection().primaryKeys())
    await db.categories.bulkAdd(additions
      .map(category => ({ ...category, projectId: id })))
    await db.points.bulkAdd(points.filter(point => !knownPoints.has(point.id))
      .map(point => ({ ...point, projectId: id })))
    await db.pointImages.bulkAdd(images.filter(image => !knownImages.has(image.id)))
    if (home && !(await db.preferences.get('home'))?.home) await db.preferences.put({ key: 'home', home })
  })
}

async function merge(data: Validated) {
  const { id, fields, archived } = data
  const existing = await database.projects.get(id)
  if (existing) {
    await addMissing(await openProject(id), data)
    return existing
  }
  return projects.create(fields, async project => {
    const db = new ProjectDatabase(`${database.name}-projekt-${project.id}`)
    try { await addMissing(db, data) }
    finally { db.close() }
  }, id, archived)
}

function checkedVertices(value: unknown, kind?: 'line') {
  if ((kind !== undefined && kind !== 'line') || !validGeometry(value, kind)) throw new Error('Ungültige Geometrie im Archiv.')
  return value.map(({ lat, lng }) => ({ lat, lng }))
}
