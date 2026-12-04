import 'fake-indexeddb/auto'
import { encryptArchive } from '../../src/modules/backup/encryption.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { strToU8, zipSync } from 'fflate'
import { importCategory, importProjects } from '../../src/modules/backup/index.ts'
import { archivePoints } from '../../src/modules/points/index.ts'
import { projects } from '../../src/modules/projects/index.ts'
import { areaSize } from '../../src/core/contracts/area.ts'

test('Linien behalten ihren Typ und ihre Eckpunkte beim Import und beim Bearbeiten', async () => {
  const project = await projects.create({ name: 'Linien', description: '', notes: '', color: '#60a5fa', visible: true })
  const vertices = [{ lat: 51, lng: 10 }, { lat: 51, lng: 10.01 }]
  const data = {
    format: 4, scope: 'category', project, images: [], categories: [{ id: 'ways', name: 'Wege' }],
    points: [{ id: 'line-test', categoryId: 'ways', name: 'Weg', description: '', notes: '',
      tags: [], ...vertices[0], vertices, kind: 'line', createdAt: new Date().toISOString() }],
  }
  const file = new File([zipSync({ 'projekt.json': strToU8(JSON.stringify(data)) }, { level: 0 })], 'linien.zip')
  try {
    await importCategory(file, project.id)
    const [line] = (await archivePoints.read(project.id)).points
    assert.equal(line.kind, 'line')
    assert.deepEqual(line.vertices, vertices)
    await assert.rejects(archivePoints.moveVertex(project.id, line.id, 0, vertices[1]), /gültige Linie/)
    const updated = await archivePoints.moveVertex(project.id, line.id, 1, { lat: 51, lng: 10.02 })
    await importCategory(file, project.id)
    assert.deepEqual((await archivePoints.read(project.id)).points, [updated])
  } finally { await projects.remove(project) }
})

test('Flächenimport erhält Eckpunkte und Eckpunktänderungen bleiben nach erneutem Import erhalten', async () => {
  const target = await projects.create({ name: 'Flächen', description: '', notes: '', color: '#60a5fa', visible: true })
  const vertices = [{ lat: 51, lng: 10 }, { lat: 51, lng: 10.01 }, { lat: 51.01, lng: 10 }]
  const data = {
    format: 3, scope: 'category', project: target, images: [],
    categories: [{ id: 'area-category', name: 'Flächen' }],
    points: [{ id: 'area-test', categoryId: 'area-category', name: 'Wiese', description: '', notes: '',
      tags: [], ...vertices[0], vertices, createdAt: new Date().toISOString() }],
  }
  const file = new File([zipSync({ 'projekt.json': strToU8(JSON.stringify(data)) }, { level: 0 })], 'flaechen.zip')
  try {
    await importCategory(file, target.id)
    const original = (await archivePoints.read(target.id)).points[0]
    assert.deepEqual(original.vertices, vertices)
    await assert.rejects(archivePoints.moveVertex(target.id, original.id, 0, vertices[1]), /gültige Fläche/)
    const updated = await archivePoints.moveVertex(target.id, original.id, 1, { lat: 51, lng: 10.02 })
    assert.ok(areaSize(updated.vertices!) > areaSize(vertices))
    await importCategory(file, target.id)
    const { points } = await archivePoints.read(target.id)
    assert.equal(points.length, 1)
    assert.deepEqual(points[0].vertices, updated.vertices)
  } finally { await projects.remove(target) }
})

test('mehrfacher ZIP-Import ergänzt Projekte ohne vorhandene Namen, Punkte oder Bilder zu überschreiben', async () => {
  const id = crypto.randomUUID()
  const original = {
    format: 1, projectId: id,
    home: { lat: 51, lng: 10, zoom: 16 },
    project: { name: 'Archivname', description: '', notes: '', color: '#60a5fa', visible: true },
    categories: [{ id: 'cat', projectId: id, name: 'Wege', visible: false }],
    points: [{ id: 'a', projectId: id, categoryId: 'cat', name: 'Erster Punkt', description: '', notes: '',
      tags: [], lat: 51, lng: 10, createdAt: new Date().toISOString() }],
    images: [{ id: 'image', pointId: 'a', name: 'Bild.png', blob: { type: 'image/png', data: 'AA==' } }],
  }
  const file = (entry: unknown) => new File([zipSync({ 'projekt.json': strToU8(JSON.stringify(entry)) }, { level: 0 })], 'archiv.zip')
  try {
    const [project] = await importProjects(file(original))
    assert.deepEqual((await archivePoints.read(id)).home, original.home)
    const localHome = { lat: 52, lng: 11, zoom: 18 }
    await archivePoints.setHome(id, localHome)
    await projects.update(project, { ...project, name: 'Mein lokaler Name' })
    await archivePoints.move(id, 'a', { lat: 52, lng: 10 })
    const added = { ...original, points: [...original.points, { ...original.points[0], id: 'b', name: 'Zweiter Punkt' }] }
    await importProjects(file({ format: 2, projects: [added] }))
    await importProjects(file({ format: 2, projects: [added] }))
    assert.deepEqual((await archivePoints.read(id)).home, localHome)
    const items = (await projects.list()).filter(item => item.id === id)
    assert.equal(items.length, 1)
    assert.equal(items[0].name, 'Mein lokaler Name')
    const { points, categories } = await archivePoints.read(id)
    assert.deepEqual(points.map(point => point.id).sort(), ['a', 'b'])
    assert.equal(points.find(point => point.id === 'a')?.lat, 52)
    assert.equal(categories.length, 1)
    assert.equal(categories[0].visible, false)
    assert.equal((await archivePoints.images(id, 'a')).length, 1)
  } finally {
    const existing = (await projects.list()).find(project => project.id === id)
    if (existing) await projects.remove(existing)
  }
})

test('importiert einen Kategorie-Export wiederholt direkt ins gewählte Zielprojekt', async () => {
  const fields = { name: 'Ziel', description: '', notes: '', color: '#60a5fa', visible: true }
  const target = await projects.create(fields)
  const projectId = crypto.randomUUID()
  const data = {
    format: 1, scope: 'category', projectId, project: fields,
    categories: [{ id: 'cat', projectId, name: 'Wege' }],
    points: [{ id: 'point', projectId, categoryId: 'cat', name: 'Start', description: '', notes: '',
      tags: [], lat: 51, lng: 10, createdAt: new Date().toISOString() }],
    images: [],
  }
  const file = new File([zipSync({ 'projekt.json': strToU8(JSON.stringify(data)) }, { level: 0 })], 'wege.zip')
  try {
    const password = 'Kategorie-Testpasswort'
    const encrypted = new File([await encryptArchive(new Uint8Array(await file.arrayBuffer()), password)], 'wege.mka')
    await assert.rejects(importCategory(encrypted, target.id, 'falsches-passwort'), /Passwort falsch/)
    assert.equal((await archivePoints.read(target.id)).categories.length, 0)
    await importCategory(encrypted, target.id, password)
    await importCategory(file, target.id)
    const { points, categories } = await archivePoints.read(target.id)
    assert.equal(categories.length, 1)
    assert.equal(points.length, 1)
    assert.equal(points[0].projectId, target.id)
    assert.equal(points[0].categoryId, categories[0].id)
    assert.equal((await projects.list()).some(project => project.id === projectId), false)
  } finally { await projects.remove(target) }
})
