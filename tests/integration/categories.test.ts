import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openProject } from '../../src/core/database/index.ts'
import { archivePoints } from '../../src/modules/points/index.ts'
import { projects } from '../../src/modules/projects/index.ts'

test('speichert die automatische Kategorie und schützt zugeordnete Punkte beim Löschen', async () => {
  const project = await projects.create({ name: 'Wege', description: '', notes: '', color: '#60a5fa', visible: true })
  const fields = { projectId: project.id, categoryId: '', name: 'Punkt', description: '', notes: '',
    tags: [], lat: 51, lng: 10 }
  try {
    const db = await openProject(project.id)
    await db.points.add({ ...fields, id: 'legacy', createdAt: new Date().toISOString() })
    const before = await archivePoints.read(project.id)
    const category = before.categories[0]
    assert.equal(category.name, 'Ohne Kategorie')
    assert.equal(before.points[0].categoryId, category.id)
    const point = await archivePoints.create(fields, [])
    assert.equal(point.categoryId, category.id)
    await assert.rejects(archivePoints.removeCategory(project.id, category.id), /zuerst einer anderen Kategorie/)
    const other = await archivePoints.saveCategory(project.id, { name: 'Wanderwege', color: '#007733' })
    await archivePoints.create({ ...fields, categoryId: other.id }, [], point.id)
    await archivePoints.create({ ...fields, categoryId: other.id }, [], 'legacy')
    assert.ok((await archivePoints.read(project.id)).categories.some(item => item.id === category.id))
    await archivePoints.removeCategory(project.id, category.id)
    assert.deepEqual((await archivePoints.read(project.id)).categories.map(item => item.id), [other.id])
  } finally { await projects.remove(project) }
})

test('speichert manuelle Reihenfolge und ordnet Punkte beim Löschen einer Kategorie um', async () => {
  const project = await projects.create({ name: 'Sortierung', description: '', notes: '', color: '#60a5fa', visible: true })
  try {
    const first = await archivePoints.saveCategory(project.id, { name: 'Alpha', color: '#60a5fa' })
    const last = await archivePoints.saveCategory(project.id, { name: 'Zulu', color: '#60a5fa' })
    await archivePoints.moveCategory(project.id, last.id, -1)
    assert.deepEqual((await archivePoints.read(project.id)).categories.map(category => category.id), [last.id, first.id])
    const point = await archivePoints.create({
      projectId: project.id, categoryId: first.id, name: 'Start', description: '', notes: '', tags: [], lat: 51, lng: 10,
    }, [{ name: 'foto.png', blob: new Blob(['test']) }])
    await archivePoints.removeCategory(project.id, first.id, last.id)
    const snapshot = await archivePoints.read(project.id)
    assert.deepEqual(snapshot.categories.map(category => category.id), [last.id])
    assert.equal(snapshot.points[0].categoryId, last.id)
    assert.equal((await archivePoints.images(project.id, point.id)).length, 1)
  } finally { await projects.remove(project) }
})

test('löscht einen Punkt mit seinen Fotos und erhält andere Punkte samt Fotos', async () => {
  const project = await projects.create({ name: 'Löschtest', description: '', notes: '', color: '#60a5fa', visible: true })
  try {
    const fields = { projectId: project.id, categoryId: '', name: 'Punkt', description: '', notes: '',
      tags: [], lat: 51, lng: 10 }
    const photo = { name: 'Bild.png', blob: new Blob(['Test']) }
    const removed = await archivePoints.create(fields, [photo])
    const retained = await archivePoints.create(fields, [photo])
    await archivePoints.removePoint(project.id, removed.id)
    assert.deepEqual((await archivePoints.read(project.id)).points.map(point => point.id), [retained.id])
    assert.equal((await archivePoints.images(project.id, removed.id)).length, 0)
    assert.equal((await archivePoints.images(project.id, retained.id)).length, 1)
  } finally { await projects.remove(project) }
})

test('Unterkategorien sind azyklisch und werden beim Löschen eine Ebene hochgestuft', async () => {
  const project = await projects.create({ name: 'Hierarchie', description: '', notes: '', color: '#60a5fa', visible: true })
  try {
    const root = await archivePoints.saveCategory(project.id, { name: 'Hauptkategorie', color: '#60a5fa' })
    const child = await archivePoints.saveCategory(project.id, { name: 'Unterkategorie', color: '#60a5fa', parentId: root.id })
    await assert.rejects(archivePoints.saveCategory(project.id, { ...root, parentId: child.id }, root.id), /Kategorienkreis/)
    await archivePoints.removeCategory(project.id, root.id)
    assert.equal((await archivePoints.read(project.id)).categories[0].parentId, undefined)
  } finally { await projects.remove(project) }
})
