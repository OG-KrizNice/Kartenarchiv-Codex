import type { CircleMarker, Map as LeafletMap, Marker } from 'leaflet'

export function allowHoldMove(map: LeafletMap, layer: Marker | CircleMarker, save: (position: { lat: number; lng: number }) => void, ctrlOnly = false) {
  const element = layer.getElement()
  if (!element) return () => {}
  let cancel: (() => void) | undefined
  function press(event: Event) {
    if (!(event instanceof PointerEvent)) return
    if (event.button !== 0 || !event.isPrimary) return
    if (ctrlOnly && !(event.ctrlKey && event.pointerType === 'mouse')) return
    const { pointerId, clientX, clientY } = event
    cancel?.()
    const original = layer.getLatLng()
    const wasDraggable = map.dragging.enabled()
    let active = false
    let moved = false
    function activate() {
      active = true
      if (wasDraggable) map.dragging.disable()
      element?.classList.add('point-moving')
    }
    const timeout = event.ctrlKey && event.pointerType === 'mouse' ? undefined : window.setTimeout(activate, 450)
    if (timeout === undefined) {
      event.preventDefault()
      activate()
    }

    function move(next: PointerEvent) {
      if (next.pointerId !== pointerId) return
      const distance = Math.hypot(next.clientX - clientX, next.clientY - clientY)
      if (!active && distance > 7) finish()
      if (active && (moved || distance > 2)) {
        next.preventDefault()
        moved = true
        layer.setLatLng(map.mouseEventToLatLng(next).wrap())
      }
    }

    function release(next: PointerEvent) {
      if (next.pointerId !== pointerId) return
      const position = layer.getLatLng()
      const shouldSave = moved && next.type === 'pointerup'
      finish()
      if (shouldSave) save({ lat: position.lat, lng: position.lng })
    }

    function finish() {
      window.clearTimeout(timeout)
      window.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', release, true)
      window.removeEventListener('pointercancel', release, true)
      window.removeEventListener('blur', finish)
      element?.classList.remove('point-moving')
      if (active && wasDraggable) map.dragging.enable()
      if (moved) layer.setLatLng(original)
      cancel = undefined
    }

    cancel = finish
    window.addEventListener('pointermove', move, { capture: true, passive: false })
    window.addEventListener('pointerup', release, true)
    window.addEventListener('pointercancel', release, true)
    window.addEventListener('blur', finish)
  }

  const contextMenu = (event: Event) => event.preventDefault()
  element.classList.add('point-hold')
  element.addEventListener('pointerdown', press)
  element.addEventListener('contextmenu', contextMenu)
  return () => {
    cancel?.()
    element.removeEventListener('pointerdown', press)
    element.removeEventListener('contextmenu', contextMenu)
  }
}
