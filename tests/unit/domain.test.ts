import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultView, readMapView } from '../../src/config/map.ts'
import { validateProject } from '../../src/modules/projects/validation.ts'

const fields = { name: '  Harz  ', description: ' Wege ', notes: ' Notiz ', color: '#60a5fa', visible: false }

test('trimmt Projektfelder und erhält die Sichtbarkeit', () => {
  assert.deepEqual(validateProject(fields), {
    name: 'Harz', description: 'Wege', notes: 'Notiz', color: '#60a5fa', visible: false,
  })
})

test('weist leere Namen, Überlängen und ungültige Farben zurück', () => {
  assert.throws(() => validateProject({ ...fields, name: ' ' }))
  assert.throws(() => validateProject({ ...fields, notes: 'a'.repeat(4001) }))
  assert.throws(() => validateProject({ ...fields, color: '#xyzxyz' }))
})

test('stellt gespeicherte Kartenansichten wieder her und ersetzt ungültige Werte', () => {
  const view = { lat: 50, lng: 7, zoom: 12, source: 'topo' }
  assert.deepEqual(readMapView(view), view)
  assert.deepEqual(readMapView(null), defaultView)
  assert.deepEqual(readMapView({ ...view, lat: NaN }), { ...defaultView, source: 'topo' })
  assert.deepEqual(readMapView({ ...view, zoom: 1 }), { ...view, zoom: 8 })
  assert.deepEqual(readMapView({ ...view, source: 'fremd' }), { ...view, source: 'dark' })
  assert.deepEqual(readMapView({ ...view, zoom: 19 }), { ...view, zoom: 18 })
  assert.deepEqual(readMapView(undefined), { lat: 52.039, lng: 10.140, zoom: 8, source: 'dark' })
})
