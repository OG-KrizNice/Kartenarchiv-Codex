import { database } from '../../core/database/index.ts'

export const settings = {
  async get(key: string) {
    return (await database.settings.get(key))?.value
  },
  async set(key: string, value: unknown) {
    await database.settings.put({ key, value, updatedAt: new Date().toISOString(), schemaVersion: 1 })
  },
}

