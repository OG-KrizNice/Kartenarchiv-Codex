import { ThemeEditor } from './ThemeEditor.tsx'
import { UpdateSettings } from './UpdateSettings.tsx'
import type { PasswordRequest } from './ArchivePasswordDialog.tsx'
import { useEffect, useRef, useState } from 'react'
import { languages, uiScales, maxClusterRadius, useLabel, useText, displayFailure } from './preferences.ts'
import type { Preferences } from './preferences.ts'
import { projects } from '../modules/projects/index.ts'
import type { Project } from '../modules/projects/index.ts'
import { archivePoints } from '../modules/points/index.ts'
import { sources } from '../config/map.ts'
import type { MapSource } from '../config/map.ts'
import { readTheme, themeDocument } from '../themes/custom.ts'
import { canvaThemes, isCanvaThemeId } from '../themes/canva.ts'
import { isSharedTheme, maxThemes, readSharedTheme } from '../themes/shared.ts'

async function loadExportCategories(projectList: Project[]) {
  const categories = await Promise.all(projectList.map(async project =>
    (await archivePoints.listCategoryNames(project.id)).map(category => ({
      ...category, projectId: project.id, projectName: project.name,
    }))))
  return categories.flat()
}

export function PreferencesPanel({ value, onChange, onClose, onImport, source, onSource, version, activeProjectId, requestPassword }: {
  value: Preferences; onChange: (value: Preferences) => void; onClose: () => void; onImport: () => void; source: MapSource; onSource: (source: MapSource) => void; version?: string; activeProjectId: string; requestPassword: PasswordRequest
}) {
  const t = useText()
  const l = useLabel()
  const activeSharedTheme = value.theme === 'shared'
    ? value.sharedThemes.find(entry => entry.id === value.activeSharedThemeId) : undefined
  const modal = useRef<HTMLDialogElement>(null)
  const [list, setList] = useState<Project[]>([])
  const [exportCategories, setExportCategories] = useState<Awaited<ReturnType<typeof loadExportCategories>>>([])
  const [status, setStatus] = useState<string | Error>('')
  const [busy, setBusy] = useState(false)
  const [editingTheme, setEditingTheme] = useState(false)
  const [exportSelection, setExportSelection] = useState('')
  const [categoryProjectId, setCategoryProjectId] = useState(activeProjectId)
  const [pendingArchive, setPendingArchive] = useState<{ file: File; password: string; kind: 'category' | 'choose' } | null>(null)
  const [importKind, setImportKind] = useState<'category' | 'project'>('category')
  useEffect(() => {
    modal.current?.showModal()
    void refreshExportList().catch(() => setStatus('Exportliste konnte nicht vollständig geladen werden.'))
  }, [])

  async function refreshExportList() {
    const projectList = await projects.list()
    setList(projectList)
    setExportCategories(await loadExportCategories(projectList))
  }

  const collator = new Intl.Collator(value.language, { sensitivity: 'base' })
  const compareNames = (a: { name: string }, b: { name: string }) => collator.compare(a.name, b.name)
  const projectOptions = [...list].sort(compareNames).map(project => ({
    key: JSON.stringify([project.id]), name: project.name, projectId: project.id, categoryId: undefined,
  }))
  const categoryOptions = [...exportCategories].sort((a, b) => compareNames(a, b) ||
    collator.compare(a.projectName, b.projectName)).map(category => ({
    key: JSON.stringify([category.projectId, category.id]), name: `${category.name} · ${category.projectName}`,
    projectId: category.projectId, categoryId: category.id,
  }))
  const selectedExport = [...projectOptions, ...categoryOptions].find(option => option.key === exportSelection)

  async function transfer(operation: () => Promise<void>) {
    setBusy(true)
    setStatus('')
    try { await operation() }
    catch (error) { setStatus(error instanceof Error ? error : new Error('Dateiübertragung fehlgeschlagen.')) }
    finally { setBusy(false) }
  }

  return <dialog ref={modal} className="settings-dialog" aria-labelledby="preferences-title" onCancel={event => {
    event.preventDefault()
    if (!busy) onClose()
  }}>
    <header className="settings-header">
      <h2 id="preferences-title">{t('Einstellungen','Settings','Paramètres','Ajustes','Impostazioni','Configurações')}</h2>
      <button type="button" className="settings-close" disabled={busy} onClick={onClose}
        aria-label={t('Einstellungen schließen','Close settings','Fermer les paramètres','Cerrar ajustes','Chiudi impostazioni','Fechar configurações')}>×</button>
    </header>
    <div className="settings-fields settings-scroll">
      <label>{t('Sprache','Language','Langue','Idioma','Lingua','Idioma')}
        <select value={value.language} onChange={event => onChange({ ...value, language: event.target.value as Preferences['language'] })}>
          {Object.entries(languages).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label>{t('Oberflächengröße','Interface size','Taille de l’interface','Tamaño de interfaz','Dimensione interfaccia','Tamanho da interface')}
        <select value={value.uiScale} onChange={event => onChange({ ...value, uiScale: Number(event.target.value) as Preferences['uiScale'] })}>
          {uiScales.map(scale => <option key={scale} value={scale}>{scale} %</option>)}
        </select>
      </label>
      <label>{t('Design','Theme','Thème','Tema','Tema','Tema')}
        <select value={activeSharedTheme ? 'shared:' + activeSharedTheme.id : value.theme} onChange={event => {
          const selected = event.target.value
          onChange(selected.startsWith('shared:')
            ? { ...value, theme: 'shared', activeSharedThemeId: selected.slice(7) }
            : { ...value, theme: selected as Preferences['theme'], activeSharedThemeId: undefined })
        }}>
          <option value="system">{t("System")}</option>
          <option value="dark">{t('Dunkel','Dark','Sombre','Oscuro','Scuro','Escuro')}</option>
          <option value="light">{t('Hell','Light','Clair','Claro','Chiaro','Claro')}</option>
          <option value="custom">{t('Eigenes Design','Custom theme','Thème personnalisé','Tema personalizado','Tema personalizzato','Tema personalizado')}</option>
          <optgroup label={t('Canva-Farbpaletten','Canva color palettes','Palettes Canva','Paletas de Canva','Palette Canva','Paletas Canva')}>
            {[...canvaThemes].map(([id, design]) => <option key={id} value={id}>{design.name}</option>)}
          </optgroup>
          {value.sharedThemes.map(entry => <option key={entry.id} value={'shared:' + entry.id}>{entry.design.name}</option>)}
        </select>
      </label>
      {(activeSharedTheme || isCanvaThemeId(value.theme)) && <label>{t('Darstellungsmodus','Appearance mode','Mode d’affichage','Modo visual','Modalità di visualizzazione','Modo de visualização')}
        <select value={activeSharedTheme?.design.mode ?? value.paletteMode ?? 'light'} onChange={event => {
          const mode = event.target.value
          if (mode !== 'light' && mode !== 'dark' && mode !== 'system') return
          if (!activeSharedTheme) {
            if (mode !== 'system') onChange({ ...value, paletteMode: mode })
            return
          }
          onChange({ ...value, sharedThemes: value.sharedThemes.map(entry => entry.id === activeSharedTheme.id
            ? { ...entry, design: { ...entry.design, mode } } : entry) })
        }}>
          {activeSharedTheme && <option value="system">{t("System")}</option>}
          <option value="light">{t('Hell','Light','Clair','Claro','Chiaro','Claro')}</option>
          <option value="dark">{t('Dunkel','Dark','Sombre','Oscuro','Scuro','Escuro')}</option>
        </select>
      </label>}
      {!!value.sharedThemes.length && <ul className="theme-collection" aria-label={t('Importierte Designs','Imported themes','Thèmes importés','Temas importados','Temi importati','Temas importados')}>
        {value.sharedThemes.map(entry => <li key={entry.id}><span>{entry.design.name}</span>
          <button type="button" disabled={busy} title={t('Design entfernen','Remove theme','Supprimer le thème','Quitar tema','Rimuovi tema','Remover tema')}
            aria-label={t('Design entfernen','Remove theme','Supprimer le thème','Quitar tema','Rimuovi tema','Remover tema') + ': ' + entry.design.name}
            onClick={() => onChange({
              ...value, sharedThemes: value.sharedThemes.filter(theme => theme.id !== entry.id),
              ...(activeSharedTheme?.id === entry.id ? { theme: 'system', activeSharedThemeId: undefined } : {}),
            })}>×</button></li>)}
      </ul>}
      <div className="settings-fields">
        <button type="button" disabled={busy} onClick={() => setEditingTheme(true)}>{t("Theme Editor")}</button>
        <a download="kartenarchiv-design.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(themeDocument(value.customTheme), null, 2))}>
          {t('Designvorlage herunterladen','Download theme template','Télécharger le modèle','Descargar plantilla','Scarica modello','Baixar modelo')}
        </a>
        <label>{t('Design-JSON laden','Load theme JSON','Charger le thème JSON','Cargar tema JSON','Carica tema JSON','Carregar tema JSON')}
          <input type="file" accept=".json,application/json" disabled={busy} onChange={event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void transfer(async () => {
              if (file.size > 16384) throw new Error('Die Design-Datei darf höchstens 16 KB groß sein.')
              const data: unknown = JSON.parse((await file.text()).replace(/^\uFEFF/, ''))
              if (isSharedTheme(data)) {
                if (value.sharedThemes.length >= maxThemes) throw new Error('Die Sammlung enthält bereits 64 Designs.')
                const design = readSharedTheme(data, file.name.replace(/\.json$/i, '').trim() || t("Importiertes Design"))
                const id = crypto.randomUUID()
                onChange({ ...value, theme: 'shared', activeSharedThemeId: id, sharedThemes: [...value.sharedThemes, { id, design }] })
              } else {
                const customTheme = readTheme(data)
                onChange({ ...value, theme: 'custom', customTheme, activeSharedThemeId: undefined })
              }
            })
          }} />
        </label>
      </div>
      <label>{l('Kartenquelle')}
        <select value={source} onChange={event => onSource(event.target.value as MapSource)}>
          {Object.entries(sources).map(([id, entry]) => <option key={id} value={id}>{entry.name}</option>)}
        </select>
      </label>
      <label>{t('Gruppierungsradius','Cluster radius','Rayon de regroupement','Radio de agrupación','Raggio di raggruppamento','Raio de agrupamento')} · {value.clusterRadius} px
        <input type="range" min="20" max={maxClusterRadius} step="4" value={value.clusterRadius}
          onChange={event => onChange({ ...value, clusterRadius: Number(event.target.value) })} />
      </label>
      <label>{t('Exportauswahl','Export selection','Sélection à exporter','Selección de exportación','Selezione esportazione','Seleção de exportação')}
        <select disabled={busy} value={selectedExport?.key ?? ''} onChange={event => setExportSelection(event.target.value)}>
          <option value="">—</option>
          <optgroup label={t('Projekte','Projects','Projets','Proyectos','Progetti','Projetos')}>
            {projectOptions.map(option => <option key={option.key} value={option.key}>{option.name}</option>)}
          </optgroup>
          {!!categoryOptions.length && <optgroup label={l('Kategorien')}>
            {categoryOptions.map(option => <option key={option.key} value={option.key}>{option.name}</option>)}
          </optgroup>}
        </select>
      </label>
      <button disabled={busy || !selectedExport} onClick={() => selectedExport && void transfer(async () => {
        const { exportProject } = await import('../modules/backup/index.ts')
        const password = await requestPassword('export')
        if (password !== undefined) await exportProject(selectedExport.projectId, selectedExport.categoryId, password)
      })}>{t('Exportieren','Export','Exporter','Exportar','Esporta','Exportar')}</button>
      <button disabled={busy || !list.length} onClick={() => void transfer(async () => {
        const { exportAllProjects } = await import('../modules/backup/index.ts')
        const password = await requestPassword('export')
        if (password !== undefined) await exportAllProjects(password)
      })}>{t('Alle Projekte exportieren','Export all projects','Exporter tous les projets','Exportar todos los proyectos','Esporta tutti i progetti','Exportar todos os projetos')}</button>
      <label>{t("Archiv importieren")}
        <input disabled={busy} type="file" accept=".zip,.mka,application/zip" onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void transfer(async () => {
            setPendingArchive(null)
            const { importProjects, archiveNeedsPassword, inspectArchive } = await import('../modules/backup/index.ts')
            const password = await archiveNeedsPassword(file) ? await requestPassword('import') : ''
            if (password === undefined) return
            const kind = await inspectArchive(file, password)
            if (kind !== 'project') {
              setPendingArchive({ file, password, kind })
              setImportKind(kind === 'category' ? 'category' : 'project')
              return
            }
            const imported = await importProjects(file, password)
            onImport()
            await refreshExportList()
            setStatus(imported.map(project => project.name).join(', ') + ' ✓')
          })
        }} />
      </label>
      {pendingArchive && <>
        {pendingArchive.kind === 'choose' && <label>{t("Archivtyp")}
          <select value={importKind} onChange={event => setImportKind(event.target.value === 'category' ? 'category' : 'project')}>
            <option value="project">{t("Projekt")}</option><option value="category">{l("Kategorie")}</option>
          </select>
        </label>}
        {importKind === 'category' && <label>{t("Zielprojekt")}
          <select value={categoryProjectId} onChange={event => setCategoryProjectId(event.target.value)}>
            <option value="">{t("Bitte wählen")}</option>
            {list.filter(project => !project.archived).map(project => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select>
        </label>}
        <button disabled={busy || (importKind === 'category' && !categoryProjectId)} onClick={() => void transfer(async () => {
          const { importCategory, importProjects } = await import('../modules/backup/index.ts')
          const { file, password } = pendingArchive
          const name = importKind === 'category' ? await importCategory(file, categoryProjectId, password)
            : (await importProjects(file, password)).map(project => project.name).join(', ')
          setPendingArchive(null)
          onImport()
          await refreshExportList()
          setStatus(name + ' ✓')
        })}>{t("Importieren")}</button>
      </>}
      <UpdateSettings version={version} />
      <small>{t("Version")} {version} · {t('Suche über','Search by','Recherche via','Búsqueda por','Ricerca via','Busca via')} <a href="https://versatiles.org/">VersaTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></small>
      {status && <p role="status">{status instanceof Error ? displayFailure(t, status.message) : status}</p>}
      <button disabled={busy} onClick={onClose}>{t('Schließen','Close','Fermer','Cerrar','Chiudi','Fechar')}</button>
    </div>
    {editingTheme && <ThemeEditor colors={value.customTheme} onClose={() => setEditingTheme(false)}
      onSave={customTheme => {
        onChange({ ...value, theme: 'custom', customTheme })
        setEditingTheme(false)
      }} />}
  </dialog>
}
