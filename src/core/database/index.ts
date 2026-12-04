import { Dexie } from 'dexie'
import type { Table } from 'dexie'
import type { Project } from '../contracts/project.ts'

import type { Category, Point, PointImage } from '../contracts/point.ts'

type Setting = { key: string; value: unknown; updatedAt: string; schemaVersion: 1 }

export class ArchiveDatabase extends Dexie {
  projects!: Table<Project, string>
  categories!: Table<Category, string>
  points!: Table<Point, string>
  pointImages!: Table<PointImage, string>
  settings!: Table<Setting, string>

  constructor(name = 'mein-kartenarchiv') {
    super(name)
    this.version(1).stores({ projects: 'id,name,updatedAt', settings: 'key' })
    this.version(2).stores({ categories: 'id,projectId', points: 'id,projectId', pointImages: 'id,pointId' })
  }
}

export const database = new ArchiveDatabase()

export type HomePosition = { lat: number; lng: number; zoom: number }

export class ProjectDatabase extends Dexie {
  categories!: Table<Category, string>
  points!: Table<Point, string>
  pointImages!: Table<PointImage, string>
  preferences!: Table<{ key: string; home?: HomePosition }, string>

  constructor(name: string) {
    super(name)
    this.version(1).stores({ categories: 'id', points: 'id', pointImages: 'id,pointId', preferences: 'key' })
  }
}

const connections = new Map<string, ProjectDatabase>()

export async function openProject(projectId: string, registry = database) {
  const name = `${registry.name}-projekt-${projectId}`
  const db = connections.get(name) ?? new ProjectDatabase(name)
  connections.set(name, db)
  await registry.transaction('rw', [registry.projects, registry.categories, registry.points, registry.pointImages, registry.settings], async () => {
    if (!await registry.projects.get(projectId)) throw new Error('Das Projekt ist nicht mehr verfügbar.')
    const key = `migration.projekt.${projectId}`
    if (await registry.settings.get(key)) return
    const categories = await registry.categories.where('projectId').equals(projectId).toArray()
    const points = await registry.points.where('projectId').equals(projectId).toArray()
    const ids = points.map(point => point.id)
    const images = ids.length ? await registry.pointImages.where('pointId').anyOf(ids).toArray() : []
    await Dexie.waitFor(Dexie.ignoreTransaction(() =>
      db.transaction('rw', [db.categories, db.points, db.pointImages], async () => {
        await db.categories.bulkPut(categories)
        await db.points.bulkPut(points)
        await db.pointImages.bulkPut(images)
      })), 120000)
    if (ids.length) await registry.pointImages.where('pointId').anyOf(ids).delete()
    await registry.points.where('projectId').equals(projectId).delete()
    await registry.categories.where('projectId').equals(projectId).delete()
    await registry.settings.put({ key, value: true, updatedAt: new Date().toISOString(), schemaVersion: 1 })
  })
  return db
}

export async function deleteProjectDatabase(projectId: string, registry: ArchiveDatabase) {
  const name = `${registry.name}-projekt-${projectId}`
  connections.get(name)?.close()
  connections.delete(name)
  await Dexie.delete(name)
}
