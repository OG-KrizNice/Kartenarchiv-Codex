import { useLabel, useText, displayFailure } from './preferences.ts'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { projectLimits, projects } from '../modules/projects/index.ts'
import type { Project, ProjectFields } from '../modules/projects/index.ts'

const emptyFields: ProjectFields = { name: '', description: '', notes: '', color: '#60a5fa', visible: true }

type Dialog = { type: 'edit'; project?: Project } | { type: 'delete'; project: Project }
const failure = (error: unknown) => error instanceof Error && error.name === 'Error'
  ? error.message : 'Der lokale Projektspeicher ist nicht verfügbar. Bitte versuche es erneut.'

export function ProjectPanel({ selected, onSelect }: { selected: string; onSelect: (id: string, name?: string, visible?: boolean) => void }) {
  const l = useLabel()
  const t = useText()
  const [items, setItems] = useState<Project[]>([])
  const [archive, setArchive] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [pending, setPending] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const modal = useRef<HTMLDialogElement>(null)

  const refresh = useCallback(async () => {
    try {
      setItems(await projects.list())
      setLoaded(true)
    } catch (error) {
      setLoaded(false)
      setError(failure(error))
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (dialog && !modal.current?.open) modal.current?.showModal()
    if (!dialog && modal.current?.open) modal.current.close()
  }, [dialog])

  async function save(action: () => Promise<unknown>) {
    setPending(true)
    setError('')
    try {
      await action()
      if (dialog?.type === 'delete' && dialog.project.id === selected) onSelect('')
      setDialog(null)
    } catch (error) {
      setError(failure(error))
    } finally {
      await refresh()
      setPending(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!dialog || pending) return
    if (dialog.type === 'delete') {
      void save(() => projects.remove(dialog.project))
      return
    }
    const form = new FormData(event.currentTarget)
    const fields = {
      name: String(form.get('name') ?? ''),
      description: String(form.get('description') ?? ''),
      notes: String(form.get('notes') ?? ''),
      color: String(form.get('color') ?? ''),
      visible: form.has('visible'),
    }
    const project = dialog.project
    void save(() => project ? projects.update(project, fields) : projects.create(fields))
  }

  const visibleItems = items.filter(project => project.archived === archive)
  const fields = dialog?.type === 'edit' ? dialog.project ?? emptyFields : emptyFields
  const title = dialog?.type === 'delete' ? t("Projekt löschen") : dialog?.project ? t("Projekt bearbeiten") : 'Neues Projekt'

  return <>
    <div className="panel-heading"><h2>{l("Projekte")}</h2>
      <button className="primary" disabled={pending} onClick={() => {
        setError('')
        setDialog({ type: 'edit' })
      }}>{l("Neues Projekt")}</button>
    </div>
    <div className="filters" role="group" aria-label={t("Projektstatus")}>
      <button aria-pressed={!archive} onClick={() => setArchive(false)}>{l("Aktiv")}</button>
      <button aria-pressed={archive} onClick={() => setArchive(true)}>{l("Archiviert")}</button>
    </div>
    {!dialog && error && <p className="error" role="alert">{displayFailure(t, error)}</p>}
    {!loaded && <button disabled={pending} onClick={() => { setError(''); void refresh() }}>{t("Liste neu laden")}</button>}
    {loaded && visibleItems.length === 0 && <p className="hint">{archive ? t("Keine archivierten Projekte.") : t("Noch keine aktiven Projekte.")}</p>}
    <ul className="project-list">
      {visibleItems.map(project => <li key={project.id}>
        <div className="project-name">
          <span className="swatch" style={{ backgroundColor: project.color }} aria-hidden="true" />
          <h3>{project.name}</h3>
        </div>
        {project.description && <p>{project.description}</p>}
        {project.notes && <p className="notes">{project.notes}</p>}
        <p className="hint">{project.visible ? t("Sichtbar") : t("Ausgeblendet")}</p>
        <div className="actions">
          <button disabled={pending} onClick={() => {
            setError('')
            setDialog({ type: 'edit', project })
          }}>{l("Bearbeiten")}</button>
          {!project.archived && <button aria-pressed={selected === project.id} onClick={() => onSelect(project.id, project.name, project.visible)}>{l("Kartenarchiv öffnen")}</button>}
          <button disabled={pending} onClick={() => void save(async () => {
            await projects.archive(project, !project.archived)
            if (project.id === selected) onSelect('')
          })}>
            {project.archived ? t("Reaktivieren") : t("Archivieren")}
          </button>
          <button disabled={pending} onClick={() => {
            setError('')
            setDialog({ type: 'delete', project })
          }}>{t("Löschen")}</button>
        </div>
      </li>)}
    </ul>
    <dialog ref={modal} aria-labelledby="project-dialog-title" onCancel={event => {
      event.preventDefault()
      if (!pending) { setError(''); setDialog(null) }
    }}>
      {dialog && <form onSubmit={submit}>
        <h2 id="project-dialog-title">{t(title)}</h2>
        {dialog.type === 'delete'
          ? <p>{t('„{name}“ sowie seine Kategorien, Punkte und Bilder werden endgültig aus diesem Browser gelöscht.').replace('{name}', () => dialog.project.name)}</p>
          : <>
            <label>{l("Name")}<input name="name" required maxLength={projectLimits.name} defaultValue={fields.name} /></label>
            <label>{l("Beschreibung")}<textarea name="description" maxLength={projectLimits.description} defaultValue={fields.description} /></label>
            <label>{t("Notizen")}<textarea name="notes" maxLength={projectLimits.notes} defaultValue={fields.notes} /></label>
            <label>{t("Projektfarbe")}<input name="color" type="color" defaultValue={fields.color} /></label>
            <label className="checkbox"><input name="visible" type="checkbox" defaultChecked={fields.visible} /> {t("Sichtbar")}</label>
          </>}
        {error && <p className="error" role="alert">{displayFailure(t, error)}</p>}
        <div className="actions">
          <button type="button" disabled={pending} onClick={() => { setError(''); setDialog(null) }}>{l("Abbrechen")}</button>
          <button className={dialog.type === 'delete' ? 'danger' : 'primary'} disabled={pending} type="submit">
            {dialog.type === 'delete' ? t("Endgültig löschen") : l("Speichern")}
          </button>
        </div>
      </form>}
    </dialog>
  </>
}
