import { Dexie } from 'dexie'
import { database, deleteProjectDatabase } from '../../core/database/index.ts'
import type { Project, ProjectFields } from '../../core/contracts/project.ts'
import { validateProject } from './validation.ts'
export type { Project, ProjectFields } from '../../core/contracts/project.ts'
export { projectLimits } from './validation.ts'

export function createProjectRepository(db = database) {
  async function mutate(project: Project, apply: (current: Project) => Promise<unknown>) {
    await db.transaction('rw', [db.projects, db.categories, db.points, db.pointImages, db.settings], async () => {
      const current = await db.projects.get(project.id)
      if (!current || current.revision !== project.revision) {
        throw new Error('Das Projekt wurde inzwischen geändert. Bitte öffne den aktuellen Stand erneut.')
      }
      await apply(current)
    })
  }

  function save(current: Project, changes: Partial<ProjectFields & { archived: boolean }>) {
    return db.projects.put({
      ...current, ...changes, revision: current.revision + 1, updatedAt: new Date().toISOString(),
    })
  }

  return {
    list: () => db.projects.orderBy('updatedAt').reverse().toArray(),
    async create(fields: ProjectFields, prepare?: (project: Project) => Promise<void>, id: string = crypto.randomUUID(), archived = false) {
      const time = new Date().toISOString()
      const project: Project = {
        ...validateProject(fields), id, createdAt: time, updatedAt: time,
        archived, schemaVersion: 1, revision: 1,
      }
      try {
        await prepare?.(project)
        await db.projects.add(project)
      } catch (error) {
        if (prepare) await deleteProjectDatabase(project.id, db)
        throw error
      }
      return project
    },
    update: (project: Project, fields: ProjectFields) =>
      mutate(project, current => save(current, validateProject(fields))),
    archive: (project: Project, archived: boolean) =>
      mutate(project, current => save(current, { archived })),
    remove: (project: Project) => mutate(project, async current => {
      const ids = await db.points.where('projectId').equals(current.id).primaryKeys()
      if (ids.length) await db.pointImages.where('pointId').anyOf(ids).delete()
      await db.points.where('projectId').equals(current.id).delete()
      await db.categories.where('projectId').equals(current.id).delete()
      await db.settings.delete(`migration.projekt.${current.id}`)
      await db.projects.delete(current.id)
      await Dexie.waitFor(Dexie.ignoreTransaction(() => deleteProjectDatabase(current.id, db)))
    }),
  }
}

export const projects = createProjectRepository()
