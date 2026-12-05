import { useText, useLabel } from '../../app/preferences.ts'
import { useCallback, useEffect, useRef, useState } from 'react'
import { circleMarker, divIcon, icon, latLngBounds, layerGroup, map, marker, tileLayer } from 'leaflet'
import type { LeafletMouseEvent, Map as LeafletMap } from 'leaflet'
import { maxZoom, minZoom, sources } from '../../config/map.ts'
import type { MapView } from '../../config/map.ts'
import 'leaflet/dist/leaflet.css'
import { allowHoldMove } from './hold-move.ts'
import { drawAreas } from './area-layer.ts'
import { geometryLabel, validGeometry } from '../../core/contracts/area.ts'
import type { Geometry } from '../../core/contracts/area.ts'
import type { ReactNode } from 'react'

type Position = { lat: number; lng: number }
type MapPoint = Position & Geometry & { id: string; categoryId: string; name: string; color?: string; icon?: Blob; clustered?: boolean }

type Props = {
  target: (Position & { label: string; zoom?: number; highlight?: boolean; vertices?: Position[] }) | null
  points: MapPoint[]
  clusterRadius: number
  onEdit: (id: string) => void
  selectedId: string
  onSelect: (id: string) => void
  onClearSelection: () => void
  loadPointPhotos: (id: string) => Promise<{ name: string; blob: Blob }[]>
  onMovePoint: (id: string, position: Position) => void
  placing: boolean
  onPoint: (position: Position) => void
  onGeometry: (vertices: Position[], kind?: 'line') => void
  homeActions: ReactNode
  onMoveVertex: (id: string, index: number, position: Position) => void
  onTogglePoint: () => void
  view: MapView
  online: boolean
  onMove: (position: Omit<MapView, 'source'>) => void
}

export default function ArchiveMap({ view, online, onMove, target, points, placing, onPoint, clusterRadius, onEdit, selectedId, onSelect, onClearSelection, onMovePoint, loadPointPhotos, onGeometry, onMoveVertex, onTogglePoint, homeActions }: Props) {
  const t = useText()
  const l = useLabel()
  const zoomIn = t('Vergrößern'), zoomOut = t('Verkleinern')
  const container = useRef<HTMLDivElement>(null)
  const instance = useRef<LeafletMap | null>(null)
  const initial = useRef(view)
  const [tileError, setTileError] = useState(false)
  const [draft, setDraft] = useState<Position[] | null>(null)
  const [draftKind, setDraftKind] = useState<Geometry['kind']>()
  const clickTimer = useRef<number | undefined>(undefined)
  const cancelSelection = useCallback(() => window.clearTimeout(clickTimer.current), [])
  const selectObject = useCallback((id: string, event: LeafletMouseEvent) => {
    if (placing || draft || event.originalEvent.ctrlKey) return
    cancelSelection()
    // Wait for a possible double click before the sidebar moves the map.
    clickTimer.current = window.setTimeout(() => onSelect(id), 350)
  }, [placing, draft, onSelect, cancelSelection])
  const editObject = useCallback((id: string) => {
    cancelSelection()
    if (!placing && !draft) onEdit(id)
  }, [placing, draft, onEdit, cancelSelection])
  useEffect(() => cancelSelection, [cancelSelection, placing, draft])
  const draftValid = Boolean(draft && validGeometry(draft, draftKind))
  const selectedShape = points.find(point => point.id === selectedId)

  function toggleGeometry(kind?: 'line') {
    if (placing) onTogglePoint()
    setDraft(draft && draftKind === kind ? null : [])
    setDraftKind(kind)
  }

  useEffect(() => {
    if (!container.current) return
    const { lat, lng, zoom } = initial.current
    const leaflet = map(container.current, {
      minZoom, maxZoom, worldCopyJump: true, doubleClickZoom: false, zoomAnimation: false,
    }).setView([lat, lng], zoom)
    leaflet.attributionControl.setPrefix(false)
    instance.current = leaflet
    const resize = new ResizeObserver(() => {
      if (container.current?.clientWidth) leaflet.invalidateSize({ animate: false, debounceMoveend: true })
    })
    resize.observe(container.current)
    return () => {
      resize.disconnect()
      leaflet.remove()
      instance.current = null
    }
  }, [])

  useEffect(() => {
    const controls = instance.current?.zoomControl.getContainer()
    for (const [selector, label] of [['.leaflet-control-zoom-in', zoomIn], ['.leaflet-control-zoom-out', zoomOut]]) {
      const button = controls?.querySelector(selector)
      button?.setAttribute('aria-label', label)
      button?.setAttribute('title', label)
    }
  }, [zoomIn, zoomOut])

  useEffect(() => {
    const leaflet = instance.current
    if (!leaflet) return
    function persist() {
      if (!leaflet?.getContainer().clientWidth) return
      const center = leaflet.getCenter().wrap()
      onMove({ lat: Math.max(-85.051129, Math.min(85.051129, center.lat)), lng: center.lng, zoom: leaflet.getZoom() })
    }
    leaflet.on('moveend', persist)
    return () => { leaflet.off('moveend', persist) }
  }, [onMove])

  useEffect(() => {
    const leaflet = instance.current
    if (!leaflet || !online) return
    const source = sources[view.source]
    if ('style' in source) {
      let cancelled = false
      let remove = () => {}
      void import('./dark-layer.ts').then(({ maplibreGL }) => {
        if (cancelled) return
        const layer = maplibreGL({ style: source.style })
        remove = () => {
          layer.remove()
          leaflet.attributionControl.removeAttribution(source.attribution)
        }
        leaflet.attributionControl.addAttribution(source.attribution)
        layer.addTo(leaflet)
        layer.getMaplibreMap().on('error', () => setTileError(true))
      }).catch(() => { if (!cancelled) setTileError(true) })
      return () => {
        cancelled = true
        remove()
        setTileError(false)
      }
    }
    const { url, attribution, maxNativeZoom } = source
    const layer = tileLayer(url, { attribution, maxZoom, maxNativeZoom, referrerPolicy: 'strict-origin-when-cross-origin' })
    let failed = false
    layer.on('loading', () => { failed = false })
    layer.on('tileerror', () => { failed = true })
    layer.on('load', () => setTileError(failed))
    layer.addTo(leaflet)
    return () => {
      layer.remove()
      setTileError(false)
    }
  }, [view.source, online])

  useEffect(() => {
    const leaflet = instance.current
    if (!leaflet) return
    function pick(event: LeafletMouseEvent) {
      const { lat, lng } = event.latlng.wrap()
      if (draft) {
        if (event.originalEvent.detail > 1) return
        setDraft(current => current && current.length < 1000 ? [...current, { lat, lng }] : current)
        return
      }
      onPoint({ lat, lng })
    }
    const trigger = placing || draft ? 'click' : 'dblclick'
    function clear() {
      cancelSelection()
      onClearSelection()
    }
    leaflet.on(trigger, pick)
    if (!placing && !draft) leaflet.on('click', clear)
    return () => {
      leaflet.off(trigger, pick)
      leaflet.off('click', clear)
    }
  }, [placing, onPoint, draft, cancelSelection, onClearSelection])

  useEffect(() => {
    if (instance.current) return drawAreas(instance.current, points, draft ?? [], draftKind, selectedId,
      selectObject, editObject, onMoveVertex, !!draft || placing)
  }, [points, draft, draftKind, selectedId, selectObject, editObject, onMoveVertex, placing])

  useEffect(() => {
    const leaflet = instance.current
    if (!leaflet || !target) return
    leaflet.invalidateSize({ animate: false, pan: false })
    if (target.vertices) {
      const bounds = latLngBounds(target.vertices)
      if (bounds.getSouthWest().equals(bounds.getNorthEast(), 0)) {
        leaflet.setView(bounds.getCenter(), maxZoom, { animate: false })
      } else {
        leaflet.fitBounds(bounds, { padding: [30, 30], maxZoom, animate: false })
      }
      return
    }
    leaflet.setView([target.lat, target.lng], target.zoom ?? maxZoom)
    if (target.highlight === false) return
    const label = document.createElement('span')
    label.textContent = target.label
    const marker = circleMarker([target.lat, target.lng], { color: '#fbbf24', radius: 8, interactive: false })
      .bindTooltip(label).addTo(leaflet)
    return () => { marker.remove() }
  }, [target])

  useEffect(() => {
    const leaflet = instance.current
    if (!leaflet) return
    const group = layerGroup().addTo(leaflet)
    const urls = new Map<Blob, string>()
    const handlers: (() => void)[] = []
    function clearMarkers() {
      handlers.splice(0).forEach(dispose => dispose())
      group.clearLayers()
    }
    function markerUrl(blob?: Blob) {
      if (!blob) return
      let url = urls.get(blob)
      if (!url) {
        url = URL.createObjectURL(blob)
        urls.set(blob, url)
      }
      return url
    }
    function redraw() {
      if (!leaflet) return
      group.clearLayers()
      const cells = new Map<string, MapPoint[]>()
      const zoom = leaflet.getZoom()
      for (const point of points) {
        if (point.vertices) continue
        const pixel = leaflet.project([point.lat, point.lng], zoom)
        const key = point.clustered && zoom < maxZoom
          ? JSON.stringify([point.categoryId, Math.floor(pixel.x / clusterRadius), Math.floor(pixel.y / clusterRadius)])
          : point.id
        const members = cells.get(key)
        if (members) members.push(point)
        else cells.set(key, [point])
      }
      for (const members of cells.values()) {
        const point = members[0]
        if (members.length > 1) {
          const lat = members.reduce((sum, item) => sum + item.lat, 0) / members.length
          const lng = members.reduce((sum, item) => sum + item.lng, 0) / members.length
          const content = document.createElement('span')
          content.className = 'cluster-content'
          content.style.setProperty('--cluster-color', point.color ?? '#2456a6')
          const url = markerUrl(point.icon)
          if (url) {
            const image = document.createElement('img')
            image.src = url
            image.alt = ''
            content.append(image)
          }
          const count = document.createElement('b')
          count.textContent = String(members.length)
          content.append(count)
          marker([lat, lng], {
            icon: divIcon({ className: 'point-cluster', html: content, iconSize: [36, 36] }), interactive: !placing && !draft,
          }).on('click', () => { cancelSelection(); leaflet.setView([lat, lng], zoom + 1) }).addTo(group)
          continue
        }
        const label = document.createElement('span')
        label.textContent = point.name
        const position: [number, number] = [point.lat, point.lng]
        const url = markerUrl(point.icon)
        const layer = url
          ? marker(position, { icon: icon({ iconUrl: url, iconSize: [28, 28], className: 'category-marker' }), alt: point.name, interactive: !placing && !draft })
          : circleMarker(position, { color: point.color ?? '#60a5fa', radius: 7, interactive: !placing && !draft, bubblingMouseEvents: false })
        const tooltip = document.createElement('div')
        tooltip.append(label)
        const gallery = document.createElement('div')
        gallery.className = 'marker-gallery'
        tooltip.append(gallery)
        let generation = 0
        let photoUrls: string[] = []
        function clearPhotos() {
          generation++
          gallery.replaceChildren()
          photoUrls.forEach(url => URL.revokeObjectURL(url))
          photoUrls = []
        }
        layer.bindTooltip(tooltip, { direction: 'top' })
          .on('tooltipopen', () => {
            const request = ++generation
            void loadPointPhotos(point.id).then(photos => {
              if (request !== generation) return
              for (const photo of photos.slice(0, 8)) {
                const url = URL.createObjectURL(photo.blob)
                photoUrls.push(url)
                const image = document.createElement('img')
                image.src = url
                image.alt = photo.name
                gallery.append(image)
              }
              layer.getTooltip()?.update()
            }).catch(() => {})
          }).on('tooltipclose', clearPhotos)
          .on('click', event => selectObject(point.id, event))
          .on('dblclick', () => editObject(point.id)).addTo(group)
        handlers.push(clearPhotos)
        if (!placing && !draft) handlers.push(allowHoldMove(leaflet, layer, position => onMovePoint(point.id, position)))
      }
    }
    redraw()
    leaflet.on('zoomend', redraw)
    return () => {
      leaflet.off('zoomend', redraw)
      clearMarkers()
      group.remove()
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [points, clusterRadius, selectObject, editObject, onMovePoint, placing, draft, loadPointPhotos, cancelSelection])

  return <div className="map-frame">
    <div className="map-canvas" aria-label={t("Interaktive Karte")} ref={container} />
    <div className="map-draw-tools" role="group" aria-label={t("Kartenwerkzeuge")}>
      {homeActions}
      <button type="button" aria-pressed={placing} onClick={() => { setDraft(null); onTogglePoint() }}>{l('Neuer Punkt')}</button>
      <button type="button" aria-pressed={!!draft && !draftKind} onClick={() => toggleGeometry()}>{t("Neue Fläche")}</button>
      <button type="button" aria-pressed={!!draft && draftKind === 'line'} onClick={() => toggleGeometry('line')}>{t("Neue Linie")}</button>
    </div>
    <div className="map-draw-status">
      {placing && <small role="status">{t("Position auf der Karte wählen.")}</small>}
      {!draft && !placing && selectedShape?.vertices && <small role="status">
        {geometryLabel(selectedShape.vertices, selectedShape.kind)} · {t('Eckpunkte mit Strg und linker Maustaste verschieben.')}
      </small>}
      {draft && <>
        <small role="status">{t("Eckpunkte anklicken.")} {draftValid ? geometryLabel(draft, draftKind)
          : draftKind ? t("Mindestens zwei aufeinanderfolgende verschiedene Eckpunkte.")
            : draft.length < 3 ? t("Mindestens drei Eckpunkte.") : t("Ecken dürfen sich nicht kreuzen oder wiederholen.")}</small>
        <button type="button" disabled={!draft.length} onClick={() => setDraft(draft.slice(0, -1))}>{t("Ecke zurück")}</button>
        <button type="button" disabled={!draftValid} onClick={() => { onGeometry(draft, draftKind); setDraft(null) }}>{t(draftKind === 'line' ? t("Linie fertig") : t("Fläche fertig"))}</button>
        <button type="button" onClick={() => setDraft(null)}>{l("Abbrechen")}</button>
      </>}
    </div>
    {!online && <p className="map-message" role="status">{t("Offline. Kartenkacheln benötigen Internet.")}</p>}
    {online && tileError && <p className="map-message" role="status">{t("Einige Kartenkacheln konnten nicht geladen werden.")}</p>}
  </div>
}
