import { circleMarker, layerGroup, polygon, polyline } from 'leaflet'
import type { LeafletMouseEvent, Map as LeafletMap } from 'leaflet'
import { geometryLabel } from '../../core/contracts/area.ts'
import type { Geometry, Vertex } from '../../core/contracts/area.ts'
import { allowHoldMove } from './hold-move.ts'

export function drawAreas(map: LeafletMap, areas: (Geometry & {
  id: string; name: string; color?: string
})[], draft: Vertex[], draftKind: Geometry['kind'], selected: string, select: (id: string, event: LeafletMouseEvent) => void,
edit: (id: string) => void, move: (id: string, index: number, position: Vertex) => void, drawing: boolean) {
  const group = layerGroup().addTo(map)
  const dispose: (() => void)[] = []
  for (const area of areas) {
    if (!area.vertices) continue
    const options = {
      color: area.color ?? '#60a5fa', fillOpacity: .25, interactive: !drawing, bubblingMouseEvents: false,
    }
    const shape = (area.kind === 'line' ? polyline(area.vertices, options) : polygon(area.vertices, options)).addTo(group)
    const label = document.createElement('span')
    label.textContent = `${area.name} · ${geometryLabel(area.vertices, area.kind)}`
    shape.bindTooltip(label, { sticky: true })
      .on('click', event => select(area.id, event)).on('dblclick', () => edit(area.id))
    if (selected === area.id && !drawing) {
      area.vertices.forEach((vertex, index) => {
        const handle = circleMarker(vertex, { radius: 6, color: '#fff', fillColor: '#2563eb',
          fillOpacity: 1, className: 'area-vertex', bubblingMouseEvents: false }).addTo(group)
        dispose.push(allowHoldMove(map, handle, position => move(area.id, index, position), true))
      })
    }
  }
  const style = { color: '#fbbf24', dashArray: '5 5', interactive: false }
  if (draft.length >= 3 && draftKind !== 'line') polygon(draft, style).addTo(group)
  else if (draft.length >= 2) polyline(draft, style).addTo(group)
  for (const vertex of draft) circleMarker(vertex, { ...style, radius: 4 }).addTo(group)
  return () => { dispose.forEach(cleanup => cleanup()); group.remove() }
}

