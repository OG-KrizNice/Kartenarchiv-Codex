import { useEffect, useState } from 'react'
import { archivePoints } from '../modules/points/index.ts'
import type { Point } from '../modules/points/index.ts'
import { geometryLabel } from '../core/contracts/area.ts'

export function PointGallery({ point, preview = false }: { point: Point; preview?: boolean }) {
  const [images, setImages] = useState<{ name: string; url: string }[]>([])
  const [error, setError] = useState(false)

  useEffect(() => {
    setImages([])
    setError(false)
    let active = true
    let urls: string[] = []
    archivePoints.images(point.projectId, point.id).then(photos => {
      if (!active) return
      const gallery = photos.map(photo => ({ name: photo.name, url: URL.createObjectURL(photo.blob) }))
      urls = gallery.map(photo => photo.url)
      setImages(gallery)
    }).catch(() => { if (active) setError(true) })
    return () => {
      active = false
      urls.forEach(url => URL.revokeObjectURL(url))
    }
  }, [point])

  if (preview && !images.length) return null
  return <div className={preview ? 'point-gallery gallery-preview' : 'point-gallery'} aria-label="Fotogalerie">
    {error && !preview && <p role="alert">Die Bilder konnten nicht geladen werden.</p>}
    {(preview ? images.slice(0, 8) : images).map(image => preview
      ? <img key={image.url} src={image.url} alt={image.name} loading="lazy" />
      : <a key={image.url} href={image.url} target="_blank" rel="noreferrer">
        <img src={image.url} alt={image.name} loading="lazy" />
      </a>)}
  </div>
}

export function PointDetails({ point }: { point: Point }) {
  return <div className="point-details">
    {point.vertices ? <p>{point.kind === 'line' ? 'Linie' : 'Fläche'} · {geometryLabel(point.vertices, point.kind)} · {point.vertices.length} Eckpunkte</p>
      : <p>GPS {point.lat.toFixed(6)}, {point.lng.toFixed(6)}</p>}
    {point.description && <p>{point.description}</p>}
    {point.notes && <p className="notes">{point.notes}</p>}
    {point.tags.length > 0 && <p>Tags {point.tags.join(', ')}</p>}
    <PointGallery key={point.id} point={point} />
  </div>
}

export function PointJump({ point, onJump, onEdit }: { point: Point; onJump: () => void; onEdit: () => void }) {
  const [showPreview, setShowPreview] = useState(false)
  return <div className="point-jump">
    <button className="point-name-button" onClick={onJump} onDoubleClick={onEdit} onPointerEnter={() => setShowPreview(true)}
      onPointerLeave={() => setShowPreview(false)} onFocus={() => setShowPreview(true)}
      onBlur={() => setShowPreview(false)}>{point.name}</button>
    {showPreview && <PointGallery key={point.id} point={point} preview />}
  </div>
}
