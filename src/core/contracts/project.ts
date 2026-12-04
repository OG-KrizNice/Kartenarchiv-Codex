export type ProjectFields = {
  name: string
  description: string
  notes: string
  color: string
  visible: boolean
}

export type Project = ProjectFields & {
  id: string
  createdAt: string
  updatedAt: string
  schemaVersion: 1
  revision: number
  archived: boolean
}

