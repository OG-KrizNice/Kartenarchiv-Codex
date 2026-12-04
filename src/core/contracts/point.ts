import type { Geometry } from './area.ts'

export type Category = { id: string; projectId: string; name: string; color?: string; icon?: Blob; clustered?: boolean; visible?: boolean; order?: number; parentId?: string }
export type Point = Geometry & {
  id: string; projectId: string; categoryId: string; name: string; description: string
  notes: string; tags: string[]; lat: number; lng: number; createdAt: string; visible?: boolean
}
export type PointImage = { id: string; pointId: string; name: string; blob: Blob }

