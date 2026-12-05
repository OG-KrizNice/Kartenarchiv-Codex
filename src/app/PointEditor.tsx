import { useLabel, useText, displayFailure } from './preferences.ts'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { archivePoints } from '../modules/points/index.ts'
import type { Category, Point } from '../modules/points/index.ts'
import { prepareImage } from '../modules/images/index.ts'
import { geometryLabel } from '../core/contracts/area.ts'
import type { Geometry, Vertex } from '../core/contracts/area.ts'

type Props = {
  projectId: string
  position: Vertex & Geometry
  categories: Category[]
  point?: Point
  onDelete?: () => Promise<void>
  onDiscard: () => void
  onSave: (point: Point) => void
}

export function PointEditor({ projectId, position, categories, point, onSave, onDelete, onDiscard }: Props) {
  const l = useLabel()
  const t = useText()
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { vertices, kind } = position
  useEffect(() => { dialog.current?.showModal() }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const read = (name: string) => String(data.get(name) ?? '').trim()
    const files = data.getAll('images').filter((file): file is File => file instanceof File && !!file.name)
    setSaving(true)
    setError('')
    try {
      const photos = []
      for (const file of files) photos.push(await prepareImage(file))
      onSave(await archivePoints.create({
        lat: vertices ? position.lat : Number(read('lat')), lng: vertices ? position.lng : Number(read('lng')),
        vertices, kind, projectId, categoryId: read('category'), name: read('name'),
        description: read('description'), notes: read('notes'),
        tags: [...new Set(read('tags').split(',').map(tag => tag.trim()).filter(Boolean))],
      }, photos, point?.id))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Der Punkt konnte nicht gespeichert werden."))
    } finally {
      setSaving(false)
    }
  }

  return <dialog ref={dialog} className="editor-dialog" aria-labelledby="point-title" onCancel={event => {
    event.preventDefault()
    if (!saving) form.current?.requestSubmit()
  }}>
    <header className="editor-header">
      <h2 id="point-title">{vertices ? (point ? t(kind === 'line' ? t("Linie bearbeiten") : t("Fläche bearbeiten")) : t(kind === 'line' ? t("Neue Linie") : t("Neue Fläche"))) : point ? l("Punkt bearbeiten") : l("Neuer Punkt")}</h2>
      <button type="submit" form="point-editor-form" className="dialog-close" aria-label={t("Schließen und speichern")} title={t("Schließen und speichern")} disabled={saving}>×</button>
    </header>
    <form id="point-editor-form" className="editor-scroll" ref={form} onSubmit={save}>
      {vertices ? <p>{geometryLabel(vertices, kind)} · {vertices.length} {t("Eckpunkte")}</p> : <div className="coordinate-fields">
        <label>{t("Latitude")}<input name="lat" type="number" step="any" min="-85.051129" max="85.051129"
          required defaultValue={position.lat} /></label>
        <label>{t("Longitude")}<input name="lng" type="number" step="any" min="-180" max="180"
          required defaultValue={position.lng} /></label>
      </div>}
      <label>{l("Name")}<input name="name" defaultValue={point?.name} maxLength={120} required /></label>
      <label>{l("Beschreibung")}<textarea name="description" defaultValue={point?.description} maxLength={1000} /></label>
      <label>{l("Infos")}<textarea name="notes" defaultValue={point?.notes} maxLength={4000} /></label>
      <label>{t("Tags, durch Kommas getrennt")}<input name="tags" defaultValue={point?.tags.join(',')} maxLength={500} /></label>
      <label>{l("Kategorie")}<select name="category" defaultValue={point?.categoryId ?? ''}><option value="">{l("Ohne Kategorie")}</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select></label>
      <label>{l("Bilder")}<input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple /></label>
      <p className="hint">{t("Bilder werden proportional auf Full HD begrenzt.")}</p>
      {error && <p role="alert" className="error">{displayFailure(t, error)}</p>}
      <div className="actions">
        {!point && <button type="button" disabled={saving} onClick={onDiscard}>{l("Abbrechen")}</button>}
        {point && onDelete && <button className="danger" type="button" disabled={saving} onClick={async () => {
          setSaving(true)
          try { await onDelete() }
          finally { setSaving(false) }
        }}>{vertices ? t(kind === 'line' ? t("Linie löschen") : t("Fläche löschen")) : t("Punkt löschen")}</button>}
        <button className="primary" disabled={saving}>{saving ? t("Speichert …") : vertices ? t(kind === 'line' ? t("Linie speichern") : t("Fläche speichern")) : l("Punkt speichern")}</button>
      </div>
    </form>
  </dialog>
}
