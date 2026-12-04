import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ArchiveDatabase, deleteProjectDatabase, openProject } from '../../src/core/database/index.ts'
import { createProjectRepository } from '../../src/modules/projects/index.ts'

test('speichert Projekte dauerhaft und schützt Änderungen vor veralteten Ständen', async () => {
  const name = `archive-test-${crypto.randomUUID()}`
  const first = new ArchiveDatabase(name)
  const reopened = new ArchiveDatabase(name)
  const repo = createProjectRepository(first)
  const second = createProjectRepository(reopened)
  const fields = { name: 'Harz', description: '', notes: '', color: '#60a5fa', visible: true }
  try {
    const project = await repo.create(fields)
    first.close()
    assert.deepEqual(await second.list(), [project])
    await second.update(project, { ...fields, visible: false })
    await assert.rejects(second.remove(project), /inzwischen geändert/)
    const [updated] = await second.list()
    assert.equal(updated.visible, false)
    await second.archive(updated, true)
    const [archived] = await second.list()
    assert.equal(archived.archived, true)
    await second.archive(archived, false)
    const [active] = await second.list()
    await second.remove(active)
    assert.deepEqual(await second.list(), [])
  } finally {
    first.close()
    reopened.close()
    await reopened.delete()
  }
})

test('übernimmt alte Projektdaten einmalig und trennt Punkte, Bilder sowie Home', async () => {
  const registry = new ArchiveDatabase(`archive-test-${crypto.randomUUID()}`)
  const repo = createProjectRepository(registry)
  const fields = { name: 'Harz', description: '', notes: '', color: '#60a5fa', visible: true }
  const first = await repo.create(fields)
  const second = await repo.create({ ...fields, name: 'Alpen' })
  try {
    await registry.categories.add({ id: 'category', projectId: first.id, name: 'Wege' })
    await registry.points.add({
      id: 'point', categoryId: 'category', projectId: first.id, name: 'Gipfel',
      description: '', notes: '', tags: [], lat: 51, lng: 10, createdAt: new Date().toISOString(),
    })
    await registry.pointImages.add({ id: 'image', pointId: 'point', name: 'Bild', blob: new Blob(['image']) })
    const archive = await openProject(first.id, registry)
    const other = await openProject(second.id, registry)
    assert.notEqual(archive.name, other.name)
    assert.equal((await archive.categories.get('category'))?.name, 'Wege')
    assert.equal(await (await archive.pointImages.get('image'))?.blob.text(), 'image')
    assert.equal(await registry.points.count(), 0)
    await archive.points.update('point', { visible: false })
    await archive.preferences.put({ key: 'home', home: { lat: 51, lng: 10, zoom: 13 } })
    assert.equal((await (await openProject(first.id, registry)).points.get('point'))?.visible, false)
    assert.equal(await other.points.count(), 0)
    assert.equal(await other.preferences.get('home'), undefined)
    await repo.remove(first)
    await assert.rejects(openProject(first.id, registry), /nicht mehr verfügbar/)
    assert.equal(await other.points.count(), 0)
  } finally {
    await deleteProjectDatabase(first.id, registry)
    await deleteProjectDatabase(second.id, registry)
    await registry.delete()
  }
})
