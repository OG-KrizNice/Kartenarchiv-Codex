import { useLabel, useText, displayFailure } from './preferences.ts'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { archivePoints } from '../modules/points/index.ts'
import type { Category } from '../modules/points/index.ts'

const iconTypes: Record<string, string> = {
  gif: 'image/gif', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', png: 'image/png',
}

async function readIcon(file: File) {
  const format = iconTypes[file.name.split('.').at(-1)?.toLowerCase() ?? '']
  if (!format || file.size > 2 * 1024 * 1024) throw new Error('Wähle GIF, JPG, SVG oder PNG bis 2 MB.')
  const icon = file.slice(0, file.size, format)
  const url = URL.createObjectURL(icon)
  try {
    const preview = new Image()
    preview.src = url
    await preview.decode()
    return icon
  } catch {
    throw new Error('Das Icon konnte nicht als Bild geöffnet werden.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function CategoryEditor({ projectId, category, categories, onSave, formId }: {
  projectId: string; category?: Category; categories: Category[]; onSave: (category: Category) => void; formId?: string
}) {
  const l = useLabel()
  const t = useText()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const file = values.get('icon')
    setPending(true)
    setError('')
    try {
      const icon = file instanceof File && file.size ? await readIcon(file)
        : values.has('removeIcon') ? undefined : category?.icon
      const result = await archivePoints.saveCategory(projectId, {
        name: String(values.get('name') ?? ''), color: String(values.get('color') ?? ''), icon, clustered: values.has('clustered'), parentId: String(values.get('parentId') ?? '') || undefined,
      }, category?.id)
      if (form.isConnected) {
        onSave(result)
        if (!category) form.reset()
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t("Die Kategorie konnte nicht gespeichert werden."))
    } finally { setPending(false) }
  }

  return <form id={formId} className="category-editor" onSubmit={submit}>
    <label>{l("Name")} <input name="name" required maxLength={120} defaultValue={category?.name} /></label>
    <label>{l("Farbe")} <input name="color" type="color" defaultValue={category?.color ?? '#60a5fa'} /></label>
    <label>{t("Übergeordnete Kategorie")}
      <select name="parentId" defaultValue={category?.parentId ?? ''}>
        <option value="">{t("Hauptkategorie")}</option>
        {categories.filter(item => item.id !== category?.id).map(item =>
          <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
    <label>{t("Icon")} <input name="icon" type="file" accept=".gif,.jpg,.jpeg,.svg,.png" /></label>
    <label className="category-check"><input name="clustered" type="checkbox" defaultChecked={category?.clustered} /> {l("Punkte auf der Karte gruppieren")}</label>
    {category?.icon && <label className="category-check"><input name="removeIcon" type="checkbox" /> {t("Icon entfernen")}</label>}
    {error && <p role="alert">{displayFailure(t, error)}</p>}
    <button disabled={pending}>{category ? l("Kategorie speichern") : l("Kategorie anlegen")}</button>
  </form>
}
