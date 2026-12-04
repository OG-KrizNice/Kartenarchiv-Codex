import { database, openProject } from '../../core/database/index.ts'
import type { HomePosition, ProjectDatabase } from '../../core/database/index.ts'
import type { Category, Point } from '../../core/contracts/point.ts'
import { validGeometry } from '../../core/contracts/area.ts'
import type { Vertex } from '../../core/contracts/area.ts'
export type { Category, Point } from '../../core/contracts/point.ts'

async function fallbackCategory(db: ProjectDatabase, projectId: string): Promise<Category> {
  const name = 'Ohne Kategorie'
  const existing = await db.categories.filter(category => category.name === name).first()
  if (existing) return existing
  const category = { id: crypto.randomUUID(), projectId, name, color: '#60a5fa' }
  await db.categories.add(category)
  return category
}

function ordered(categories: Category[]) {
  return categories.sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
}

export const archivePoints = {
  async listCategoryNames(projectId: string) {
    const db = await openProject(projectId)
    return (await db.categories.toArray()).map(({ id, name }) => ({ id, name }))
  },
  async read(projectId: string) {
    const db = await openProject(projectId)
    return db.transaction('rw', [db.categories, db.points, db.preferences], async () => {
      const categories = await db.categories.toArray()
      const points = await db.points.toArray()
      const ids = new Set(categories.map(category => category.id))
      const uncategorized = points.filter(point => !ids.has(point.categoryId))
      if (uncategorized.length) {
        const fallback = await fallbackCategory(db, projectId)
        if (!ids.has(fallback.id)) categories.push(fallback)
        for (const point of uncategorized) point.categoryId = fallback.id
        await db.points.bulkPut(uncategorized)
      }
      return { categories: ordered(categories), points, home: (await db.preferences.get('home'))?.home }
    })
  },
  async removeCategory(projectId: string, id: string, destination?: string) {
    const db = await openProject(projectId)
    await db.transaction('rw', [db.categories, db.points], async () => {
      const category = await db.categories.get(id)
      if (!category) throw new Error('Die Kategorie ist nicht mehr verfügbar.')
      const members = await db.points.filter(point => point.categoryId === id).toArray()
      if (members.length) {
        const target = destination === ''
          ? await fallbackCategory(db, projectId)
          : destination ? await db.categories.get(destination) : undefined
        if (!target || target.id === id) throw new Error('Ordne die GPS-Punkte zuerst einer anderen Kategorie zu.')
        await db.points.bulkPut(members.map(point => ({ ...point, categoryId: target.id })))
      }
      await db.categories.filter(item => item.parentId === id).modify({ parentId: category.parentId })
      await db.categories.delete(id)
    })
  },
  async moveCategory(projectId: string, id: string, direction: -1 | 1) {
    const db = await openProject(projectId)
    return db.transaction('rw', db.categories, async () => {
      const categories = ordered(await db.categories.toArray())
      const index = categories.findIndex(category => category.id === id)
      const siblings = index < 0 ? [] : categories.filter(item => item.parentId === categories[index].parentId)
      const sibling = siblings[siblings.findIndex(item => item.id === id) + direction]
      const next = sibling ? categories.findIndex(item => item.id === sibling.id) : -1
      if (index < 0 || next < 0 || next >= categories.length) return categories
      const [moved] = categories.splice(index, 1)
      categories.splice(next, 0, moved)
      const updated = categories.map((category, order) => ({ ...category, order }))
      await db.categories.bulkPut(updated)
      return updated
    })
  },
  async setHome(projectId: string, home: HomePosition) {
    const db = await openProject(projectId)
    await db.preferences.put({ key: 'home', home })
  },
  async moveVertex(projectId: string, id: string, index: number, position: Vertex) {
    const db = await openProject(projectId)
    return db.transaction('rw', db.points, async () => {
      const point = await db.points.get(id)
      if (!point?.vertices?.[index]) throw new Error('Der Eckpunkt ist nicht mehr verfügbar.')
      const vertices = point.vertices.map((vertex, i) => i === index ? position : vertex)
      if (!validGeometry(vertices, point.kind)) throw new Error(point.kind === 'line'
        ? 'Die Änderung ergibt keine gültige Linie.' : 'Die Änderung ergibt keine gültige Fläche.')
      const updated = { ...point, ...vertices[0], vertices }
      await db.points.put(updated)
      return updated
    })
  },
  async move(projectId: string, id: string, position: Pick<Point, 'lat' | 'lng'>) {
    if (!Number.isFinite(position.lat) || Math.abs(position.lat) > 85.051129 ||
        !Number.isFinite(position.lng) || Math.abs(position.lng) > 180) throw new Error('Ungültige Koordinaten.')
    const db = await openProject(projectId)
    if (!(await db.points.update(id, position))) throw new Error('Der Punkt ist nicht mehr verfügbar.')
  },
  async setCategoryVisibility(projectId: string, id: string, visible: boolean) {
    const db = await openProject(projectId)
    if (!(await db.categories.update(id, { visible }))) throw new Error('Die Kategorie ist nicht mehr verfügbar.')
  },
  async setVisibility(projectId: string, id: string, visible: boolean) {
    const db = await openProject(projectId)
    if (!(await db.points.update(id, { visible }))) throw new Error('Der Punkt ist nicht mehr verfügbar.')
  },
  async saveCategory(projectId: string, fields: Pick<Category, 'name' | 'color' | 'icon' | 'clustered' | 'parentId'>, id?: string) {
    const name = fields.name.trim()
    if (!name || name.length > 120) throw new Error('Bitte gib einen Kategorienamen mit bis zu 120 Zeichen ein.')
    if (!fields.color || !/^#[0-9a-f]{6}$/i.test(fields.color)) throw new Error('Ungültige Kategoriefarbe.')
    const db = await openProject(projectId)
    return db.transaction('rw', db.categories, async () => {
      const current = id ? await db.categories.get(id) : undefined
      if (id && !current) throw new Error('Die Kategorie ist nicht mehr verfügbar.')
      const seen = new Set(id ? [id] : [])
      let parentId = fields.parentId
      while (parentId) {
        if (seen.has(parentId)) throw new Error('Diese Zuordnung würde einen Kategorienkreis erzeugen.')
        seen.add(parentId)
        const parent = await db.categories.get(parentId)
        if (!parent) throw new Error('Die übergeordnete Kategorie ist nicht verfügbar.')
        parentId = parent.parentId
      }
      const category: Category = { ...current, ...fields, name, projectId, id: current?.id ?? crypto.randomUUID() }
      await db.categories.put(category)
      return category
    })
  },
  async create(fields: Omit<Point, 'id' | 'createdAt' | 'visible'>, photos: { name: string; blob: Blob }[], id?: string) {
    if ((fields.vertices !== undefined || fields.kind) && !validGeometry(fields.vertices, fields.kind)) {
      throw new Error('Ungültige Geometrie.')
    }
    const name = fields.name.trim()
    if (!name) throw new Error('Bitte gib einen Namen für den Punkt ein.')
    if (!Number.isFinite(fields.lat) || Math.abs(fields.lat) > 90 ||
        !Number.isFinite(fields.lng) || Math.abs(fields.lng) > 180) throw new Error('Ungültige Koordinaten.')
    const project = await database.projects.get(fields.projectId)
    if (!project || project.archived) throw new Error('Das aktive Projekt ist nicht mehr verfügbar.')
    const point = { ...fields, name, visible: true, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
    const db = await openProject(point.projectId)
    await db.transaction('rw', [db.categories, db.points, db.pointImages], async () => {
      if (point.categoryId && !await db.categories.get(point.categoryId)) {
        throw new Error('Diese Kategorie gehört nicht zum ausgewählten Projekt.')
      }
      if (!point.categoryId) point.categoryId = (await fallbackCategory(db, point.projectId)).id
      if (id) {
        const previous = await db.points.get(id)
        if (!previous) throw new Error('Der Punkt ist nicht mehr verfügbar.')
        Object.assign(point, { id, createdAt: previous.createdAt, visible: previous.visible !== false })
        if (previous.vertices) Object.assign(point, previous.vertices[0], { vertices: previous.vertices, kind: previous.kind })
        await db.points.put(point)
      } else {
        await db.points.add(point)
      }
      if (photos.length) await db.pointImages.bulkAdd(photos.map(photo => ({ ...photo, pointId: point.id, id: crypto.randomUUID() })))
    })
    return point
  },
  async removePoint(projectId: string, id: string) {
    const db = await openProject(projectId)
    await db.transaction('rw', [db.points, db.pointImages], async () => {
      if (!await db.points.get(id)) throw new Error('Der Punkt ist nicht mehr verfügbar.')
      await db.pointImages.where('pointId').equals(id).delete()
      await db.points.delete(id)
    })
  },
  async images(projectId: string, pointId: string) {
    const db = await openProject(projectId)
    return db.pointImages.where('pointId').equals(pointId).toArray()
  },
}
