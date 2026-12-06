import { Fragment, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { defaultHome, defaultView, readMapView } from '../config/map.ts'
import type { MapView } from '../config/map.ts'
import { settings } from '../modules/settings/index.ts'
import { registerOffline, useOnline } from '../modules/offline/index.ts'
import { ProjectPanel } from './ProjectPanel.tsx'
import { PlaceSearch } from './PlaceSearch.tsx'
import { PointSearch } from './PointSearch.tsx'
import { PointEditor } from './PointEditor.tsx'
import { PointDetails, PointJump } from './PointDetails.tsx'
import { archivePoints } from '../modules/points/index.ts'
import type { Category, Point } from '../modules/points/index.ts'
import type { Geometry, Vertex } from '../core/contracts/area.ts'
import type { Place } from '../modules/search/index.ts'
import { CategoryEditor } from './CategoryEditor.tsx'
import { PreferencesPanel } from './PreferencesPanel.tsx'
import { ArchivePasswordDialog } from './ArchivePasswordDialog.tsx'
import type { PasswordRequest } from './ArchivePasswordDialog.tsx'
import { defaults, themes, uiScales, maxClusterRadius, languages, LocaleContext, textFor, labelFor, directionFor, displayFailure } from './preferences.ts'
import type { CSSProperties, ReactNode } from 'react'
import type { Preferences } from './preferences.ts'
import { readTheme, template, themeVariables } from '../themes/custom.ts'
import { readSharedTheme, resolveThemeMode, restoreSharedThemes, sharedThemeVariables } from '../themes/shared.ts'
import { canvaThemes, isCanvaThemeId } from '../themes/canva.ts'
import blurpleDocument from '../themes/blurple-studio.json'

const ArchiveMap = lazy(() => import('../modules/map/index.tsx'))
const viewKey = 'map.view'
const blurple = readSharedTheme(blurpleDocument)
type PointOrder = 'default' | 'name' | 'name-desc' | 'newest' | 'oldest' | 'id'
type CategoryOrder = 'manual' | 'name' | 'name-desc' | 'id' | 'count' | 'count-asc'
type ArchiveOrder = { categories: CategoryOrder; points: Record<string, PointOrder> }
const defaultOrder: ArchiveOrder = { categories: 'manual', points: {} }
const version = document.querySelector<HTMLMetaElement>('meta[name=archive-version]')?.content

export function App() {
  const [preferences, setPreferences] = useState(defaults)
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    const updateScheme = () => setSystemDark(scheme.matches)
    updateScheme()
    scheme.addEventListener('change', updateScheme)
    return () => scheme.removeEventListener('change', updateScheme)
  }, [])
  const [showSettings, setShowSettings] = useState(false)
  const [passwordDialog, setPasswordDialog] = useState<{
    mode: Parameters<PasswordRequest>[0]; resolve: (password?: string) => void
  } | null>(null)
  const requestPassword: PasswordRequest = mode => new Promise(resolve => setPasswordDialog({ mode, resolve }))
  const [projectRefresh, setProjectRefresh] = useState(0)
  const [editingCategory, setEditingCategory] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)
  const [deletingCategory, setDeletingCategory] = useState(false)
  const [editingPoint, setEditingPoint] = useState<Point | null>(null)
  const t = textFor(preferences.language)
  const l = labelFor(preferences.language)
  const [tab, setTab] = useState<'map' | 'projects'>('map')
  const [view, setView] = useState<MapView | null>(null)
  const [update, setUpdate] = useState<(() => Promise<void>) | null>(null)
  const [error, setError] = useState('')
  const current = useRef(defaultView)
  const online = useOnline()
  const [target, setTarget] = useState<(Place & { zoom?: number; highlight?: boolean; vertices?: Vertex[] }) | null>(null)
  const [projectId, setProjectId] = useState('')
  const [projectName, setProjectName] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [points, setPoints] = useState<Point[]>([])
  const [order, setOrder] = useState(defaultOrder)
  const [home, setHome] = useState<Omit<MapView, 'source'>>()
  const [projectVisible, setProjectVisible] = useState(true)
  const [homePending, setHomePending] = useState(false)
  const activeProject = useRef('')
  const [visibilityPending, setVisibilityPending] = useState(false)

  async function togglePoint(point: Point) {
    const visible = point.visible === false
    setVisibilityPending(true)
    try {
      await archivePoints.setVisibility(point.projectId, point.id, visible)
      setPoints(current => current.map(item => item.id === point.id ? { ...item, visible } : item))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Die Punktsichtbarkeit konnte nicht gespeichert werden.')
    } finally {
      setVisibilityPending(false)
    }
  }

  const [placing, setPlacing] = useState(false)
  const [position, setPosition] = useState<(Vertex & Geometry) | null>(null)

  useEffect(() => {
    if (!projectId) return
    let active = true
    settings.get(`archive.order.${projectId}`).then(value => {
      if (active && value) setOrder(value as ArchiveOrder)
    }).catch(() => { if (active) setError('Sortierung konnte nicht geladen werden.') })
    archivePoints.read(projectId)
      .then(({ categories: list, points: saved, home }) => {
        if (active) { setCategories(list); setPoints(saved); setHome(home) }
      })
      .catch(() => { if (active) setError('Projektdaten konnten nicht geladen werden.') })
    return () => { active = false }
  }, [projectId])

  function selectProject(id: string, name = '', visible = true) {
    if (homePending) return
    activeProject.current = id
    setOrder(defaultOrder)
    setEditingCategory('')
    setCreatingCategory(false)
    setEditingPoint(null)
    setDeleteTarget(null)
    setSelectedId('')
    setProjectId(id)
    setProjectName(name)
    setProjectVisible(visible)
    setHome(undefined)
    setTab('map')
    setTarget(null)
    setPlacing(false)
    setPosition(null)
    setCategories([])
    setPoints([])
  }

  const movePoint = useCallback(async (id: string, position: { lat: number; lng: number }) => {
    try {
      await archivePoints.move(projectId, id, position)
      if (activeProject.current === projectId) {
        setPoints(items => items.map(item => item.id === id ? { ...item, ...position } : item))
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Der Punkt konnte nicht verschoben werden.')
    }
  }, [projectId])

  const choosePoint = useCallback((coordinates: { lat: number; lng: number }) => {
    if (!projectId) {
      setError(t("Wähle zuerst ein aktives Projekt aus."))
      return
    }
    setEditingPoint(null)
    setPosition(coordinates)
    setPlacing(false)
  }, [projectId])

  const moveVertex = useCallback(async (id: string, index: number, position: Vertex) => {
    try {
      const updated = await archivePoints.moveVertex(projectId, id, index, position)
      if (activeProject.current === projectId) {
        setPoints(items => items.map(item => item.id === id ? updated : item))
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Der Eckpunkt konnte nicht verschoben werden.')
    }
  }, [projectId])

  useEffect(() => {
    settings.get(viewKey).then(value => {
      current.current = readMapView(value)
      setView(current.current)
    }).catch(() => {
      setError('Die gespeicherte Kartenansicht konnte nicht gelesen werden.')
      setView(defaultView)
    })
    const offlineError = () => setError('Die Offline-App konnte nicht eingerichtet werden.')
    registerOffline(apply => setUpdate(() => apply), offlineError).catch(offlineError)
  }, [])

  useEffect(() => {
    settings.get('ui.preferences').then(raw => {
      if (!raw || typeof raw !== 'object') return
      const value = raw as Partial<Preferences>
      const sharedThemes = restoreSharedThemes(value.sharedThemes)
      const activeSharedThemeId = sharedThemes.find(entry => entry.id === value.activeSharedThemeId)?.id
      setPreferences({
        language: value.language && Object.hasOwn(languages, value.language) ? value.language : defaults.language,
        theme: value.theme === 'shared' && !activeSharedThemeId ? 'system'
          : value.theme && (isCanvaThemeId(value.theme) || themes.includes(value.theme)) ? value.theme : defaults.theme,
        sharedThemes,
        activeSharedThemeId,
        paletteMode: value.paletteMode === 'dark' ? 'dark' : 'light',
        clusterRadius: typeof value.clusterRadius === 'number' && value.clusterRadius >= 20 && value.clusterRadius <= maxClusterRadius
          ? value.clusterRadius : defaults.clusterRadius,
        uiScale: value.uiScale && uiScales.includes(value.uiScale) ? value.uiScale : defaults.uiScale,
        customTheme: value.customTheme ? readTheme(value.customTheme) : undefined,
      })
    }).catch(() => setError('Die Einstellungen konnten nicht geladen werden.'))
  }, [])

  useEffect(() => {
    document.documentElement.lang = preferences.language
    document.documentElement.dir = directionFor(preferences.language)
  }, [preferences.language])

  function changePreferences(value: Preferences) {
    setPreferences(value)
    settings.set('ui.preferences', value).catch(() => setError('Die Einstellungen konnten nicht gespeichert werden.'))
  }

  const changeView = useCallback((change: Partial<MapView>) => {
    current.current = readMapView({ ...current.current, ...change })
    setView(current.current)
    settings.set(viewKey, current.current)
      .catch(() => setError('Die Kartenansicht konnte nicht gespeichert werden.'))
  }, [])

  const children = new Map<string | undefined, Category[]>()
  for (const category of categories) {
    const siblings = children.get(category.parentId) ?? []
    siblings.push(category)
    children.set(category.parentId, siblings)
  }
  function editPoint(point: Point) {
    setPlacing(false)
    setEditingPoint(point)
    setPosition(point)
  }

  const grouped = new Map(categories.map(category => [category.id, { category, points: [] as Point[] }]))
  for (const point of points) {
    grouped.get(point.categoryId)?.points.push(point)
  }

  function saveOrder(next: ArchiveOrder) {
    setOrder(next)
    void settings.set(`archive.order.${projectId}`, next)
      .catch(() => setError('Sortierung konnte nicht gespeichert werden.'))
  }

  const collator = new Intl.Collator(preferences.language, { numeric: true, sensitivity: 'base' })

  function goTo(lat: number, lng: number, label: string, zoom?: number) {
    setTab('map')
    setTarget({ lat, lng, label, zoom, highlight: false })
  }

  function jumpToPoint(point: Point) {
    setTab('map')
    setTarget({ lat: point.lat, lng: point.lng, label: point.name, vertices: point.vertices,
      highlight: false })
  }

  function zoomToCategory(category: Category) {
    const pending = [category.id]
    const vertices: Vertex[] = []
    while (pending.length) {
      const id = pending.pop()!
      const group = grouped.get(id)
      if (projectVisible && group?.category.visible !== false) {
        for (const point of group?.points ?? []) {
          if (point.visible !== false) vertices.push(...(point.vertices ?? [point]))
        }
      }
      for (const child of children.get(id) ?? []) pending.push(child.id)
    }
    if (!vertices.length) {
      setError(t("In dieser Kategorie sind keine sichtbaren Einträge vorhanden."))
      return
    }
    setTab('map')
    setTarget({ ...vertices[0], label: category.name, vertices })
  }

  async function saveHome() {
    const { lat, lng, zoom } = current.current
    const position = { lat, lng, zoom }
    setHomePending(true)
    try {
      await archivePoints.setHome(projectId, position)
      if (activeProject.current === projectId) setHome(position)
    } catch {
      setError('Die Home-Position konnte nicht gespeichert werden.')
    } finally { setHomePending(false) }
  }

  const [sorting, setSorting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)

  async function refreshProject(id: string) {
    const result = await archivePoints.read(id)
    if (activeProject.current === id) {
      setCategories(result.categories)
      setPoints(result.points)
      setHome(result.home)
    }
  }

  async function deleteCategory(category: Category, destination?: string) {
    setDeletingCategory(true)
    try {
      await archivePoints.removeCategory(category.projectId, category.id, destination)
      await refreshProject(category.projectId)
      setEditingCategory('')
      setDeleteTarget(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Die Kategorie konnte nicht gelöscht werden.')
    } finally { setDeletingCategory(false) }
  }

  async function moveCategory(category: Category, direction: -1 | 1) {
    setSorting(true)
    try {
      const updated = await archivePoints.moveCategory(category.projectId, category.id, direction)
      if (activeProject.current === category.projectId) setCategories(updated)
    } catch {
      setError('Die Reihenfolge konnte nicht gespeichert werden.')
    } finally { setSorting(false) }
  }

  const [deletingPoint, setDeletingPoint] = useState(false)
  const [selectedId, setSelectedId] = useState('')
  const selectedPoint = points.find(point => point.id === selectedId)
  const closeDetails = useCallback(() => setSelectedId(''), [])

  async function deletePoint(point: Point) {
    if (!window.confirm(t('„{name}“ und seine Fotos endgültig löschen?').replace('{name}', () => point.name))) return
    setDeletingPoint(true)
    try {
      await archivePoints.removePoint(point.projectId, point.id)
      if (activeProject.current === point.projectId) {
        setPoints(items => items.filter(item => item.id !== point.id))
        setSelectedId(current => current === point.id ? '' : current)
        if (editingPoint?.id === point.id) {
          setPosition(null)
          setEditingPoint(null)
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Der Punkt konnte nicht gelöscht werden.')
    } finally { setDeletingPoint(false) }
  }

  const loadPointPhotos = useCallback(async (id: string) => archivePoints.images(projectId, id), [projectId])

  const [categoryVisibilityPending, setCategoryVisibilityPending] = useState(false)

  async function toggleCategory(category: Category, visible: boolean) {
    setCategoryVisibilityPending(true)
    setCategories(current => current.map(item => item.id === category.id ? { ...item, visible } : item))
    try {
      await archivePoints.setCategoryVisibility(category.projectId, category.id, visible)
    } catch (reason) {
      if (activeProject.current === category.projectId) {
        setCategories(current => current.map(item => item.id === category.id ? { ...item, visible: category.visible } : item))
      }
      setError(reason instanceof Error ? reason.message : 'Die Kategorie konnte nicht umgeschaltet werden.')
    } finally { setCategoryVisibilityPending(false) }
  }

  const [exportingCategory, setExportingCategory] = useState(false)

  async function exportCategory(category: Category) {
    setExportingCategory(true)
    try {
      const { exportProject } = await import('../modules/backup/index.ts')
      const password = await requestPassword('export')
      if (password !== undefined) await exportProject(projectId, category.id, password)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Die Kategorie konnte nicht exportiert werden.')
    } finally { setExportingCategory(false) }
  }

  function renderCategories(parentId?: string, depth = 0): ReactNode {
    const list = children.get(parentId) ?? []
    const ordered = order.categories === 'manual' ? list : [...list].sort((a, b) => {
      if (order.categories === 'id') return collator.compare(a.id, b.id)
      if (order.categories === 'count' || order.categories === 'count-asc') {
        const count = (id: string) => grouped.get(id)?.points.filter(point => !point.vertices).length ?? 0
        const difference = count(a.id) - count(b.id)
        if (difference) return order.categories === 'count-asc' ? difference : -difference
      }
      if (order.categories === 'name-desc') return collator.compare(b.name, a.name)
      return collator.compare(a.name, b.name)
    })
    return ordered.map(category => {
          const pointOrder = order.points[category.id] ?? 'default'
          const entries = grouped.get(category.id)?.points ?? []
          const sortedPoints = entries.filter(point => !point.vertices).sort((a, b) => {
            if (pointOrder === 'name') return collator.compare(a.name, b.name)
            if (pointOrder === 'name-desc') return collator.compare(b.name, a.name)
            if (pointOrder === 'id') return collator.compare(a.id, b.id)
            if (pointOrder === 'newest') return b.createdAt.localeCompare(a.createdAt)
            if (pointOrder === 'oldest') return a.createdAt.localeCompare(b.createdAt)
            return 0
          })
          let pointIndex = 0
          const members = entries.map(point => point.vertices ? point : sortedPoints[pointIndex++])
          const siblings = children.get(category.parentId) ?? []
          const index = siblings.findIndex(item => item.id === category.id)
          return <Fragment key={category.id}>
          <details className={depth ? 'category-card subcategory-card' : 'category-card'} open
            data-indented={depth > 0 && depth <= 5 || undefined}>
            <summary className="category-heading">
              <span className="category-dot" style={{ background: category.color }} />
              <button type="button" className="category-name" title={t("Kategorie auf der Karte zeigen")}
                onClick={event => {
                  event.preventDefault()
                  event.stopPropagation()
                  zoomToCategory(category)
                }}>{category.name}</button>
              <input className="category-visibility" type="checkbox" checked={category.visible !== false}
                disabled={categoryVisibilityPending}
                aria-label={t(`Punkte zeigen: ${category.name}`, `Show points: ${category.name}`, `Afficher les points : ${category.name}`,
                  `Mostrar puntos: ${category.name}`, `Mostra punti: ${category.name}`, `Mostrar pontos: ${category.name}`)}
                onClick={event => event.stopPropagation()}
                onChange={event => void toggleCategory(category, event.target.checked)} />
              {category.id && <button type="button" className="category-menu" aria-label={l("Kategorie bearbeiten")}
                aria-expanded={editingCategory === category.id}
                onClick={event => {
                  event.stopPropagation()
                  setDeleteTarget(null); setEditingCategory(category.id)
                }}>⋯</button>}
            </summary>
            {members.map(point => <div className="point-row" key={point.id}>
              <div className="point-row-heading">
                <PointJump point={point} onJump={() => jumpToPoint(point)} onEdit={() => editPoint(point)} />
                <button type="button" className="point-menu" aria-label={t("Details")} title={t("Objektdetails")}
                  aria-expanded={selectedId === point.id} onClick={() => {
                    setTab('map')
                    setSelectedId(point.id)
                  }}>…</button>
              </div>
            </div>)}
            {renderCategories(category.id, depth + 1)}
          </details>
            {editingCategory === category.id && <dialog className="category-actions-dialog editor-dialog" ref={element => {
              if (element && !element.open) element.showModal()
            }} onCancel={event => {
              event.preventDefault()
              if (!deletingCategory && !exportingCategory) {
                if (deleteTarget?.id === category.id) setDeleteTarget(null)
                else document.querySelector<HTMLFormElement>(`form#category-editor-${category.id}`)?.requestSubmit()
              }
            }} aria-label={`Kategorie bearbeiten: ${category.name}`}>
              <header className="editor-header">
                <h2>{category.name}</h2>
                <button type="submit" form={`category-editor-${category.id}`} className="dialog-close" aria-label={t("Schließen und speichern")} title={t("Schließen und speichern")} disabled={deletingCategory || exportingCategory}>×</button>
              </header>
              <div className="editor-scroll">
              <label>{t("GPS-Punkte sortieren")}
                <select value={pointOrder} onChange={event => saveOrder({
                  ...order, points: { ...order.points, [category.id]: event.target.value as PointOrder },
                })}>
                  <option value="default">{t("Standard")}</option>
                  <option value="name">{t("Name (A–Z)")}</option>
                  <option value="name-desc">{t("Name (Z–A)")}</option>
                  <option value="id">ID</option>
                  <option value="newest">{t("Neueste zuerst")}</option>
                  <option value="oldest">{t("Älteste zuerst")}</option>
                </select>
              </label>
              <CategoryEditor projectId={projectId} category={category} categories={categories}
              formId={`category-editor-${category.id}`}
              onSave={updated => {
                setCategories(current => current.map(item => item.id === updated.id ? updated : item))
                setEditingCategory('')

              }} />
              <button type="button" className="category-export" disabled={exportingCategory}
                onClick={() => void exportCategory(category)}>
                {t('Kategorie exportieren','Export category','Exporter la catégorie','Exportar categoría','Esporta categoria','Exportar categoria')}
              </button>
              {order.categories === 'manual' && <div className="category-sort">
                <button disabled={sorting || index === 0} onClick={() => void moveCategory(category, -1)}>↑ {t('Nach oben')}</button>
                <button disabled={sorting || index === siblings.length - 1} onClick={() => void moveCategory(category, 1)}>↓ {t('Nach unten')}</button>
              </div>}
              <button type="button" className="category-delete" disabled={deletingCategory}
                onClick={() => setDeleteTarget(category)}>
                {t('Kategorie löschen','Delete category','Supprimer la catégorie','Eliminar categoría','Elimina categoria','Eliminar categoria')}
              </button>
            {deleteTarget?.id === category.id && <form className="category-editor" onSubmit={event => {
              event.preventDefault()
              const destination = new FormData(event.currentTarget).get('destination')
              void deleteCategory(category, destination === '__fallback' ? '' : typeof destination === 'string' ? destination : undefined)
            }}>
              <p>{t('„{name}“ löschen?').replace('{name}', () => category.name)}</p>
              {members.length > 0 && <label>{members.length} {t("GPS-Punkte verschieben nach")}
                <select name="destination" required defaultValue={category.name === 'Ohne Kategorie' ? '' : '__fallback'}>
                  {category.name === 'Ohne Kategorie'
                    ? <option value="" disabled>{t("Andere Kategorie wählen")}</option>
                    : <option value="__fallback">{l("Ohne Kategorie")}</option>}
                  {categories.filter(item => item.id !== category.id && item.name !== 'Ohne Kategorie')
                    .map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>}
              {members.length > 0 && category.name === 'Ohne Kategorie' && categories.length === 1 &&
                <p>{t("Lege zuerst eine Zielkategorie an. Die GPS-Punkte bleiben erhalten.")}</p>}
              <div className="actions">
                <button type="button" disabled={deletingCategory} onClick={() => setDeleteTarget(null)}>{l("Abbrechen")}</button>
                <button className="danger" disabled={deletingCategory ||
                  (members.length > 0 && category.name === 'Ohne Kategorie' && categories.length === 1)}>{t("Löschen bestätigen")}</button>
              </div>
            </form>}
              </div>
            </dialog>}
          </Fragment>
    })
  }

  const standardMode = preferences.theme === 'light' || preferences.theme === 'dark' || preferences.theme === 'system'
    ? preferences.theme : undefined
  const catalogTheme = isCanvaThemeId(preferences.theme) ? canvaThemes.get(preferences.theme) : undefined
  const shared = standardMode ? blurple : catalogTheme ?? (preferences.theme === 'shared'
    ? preferences.sharedThemes.find(entry => entry.id === preferences.activeSharedThemeId)?.design : undefined)
  const sharedMode = shared
    ? resolveThemeMode(catalogTheme ? preferences.paletteMode ?? 'light' : standardMode ?? shared.mode, systemDark) : undefined
  const studioLayout = preferences.theme === 'shared' && shared?.name === blurple.name
  const settingsLabel = t('Einstellungen','Settings','Paramètres','Ajustes','Impostazioni','Configurações')
  const displayTheme = sharedMode ?? preferences.theme
  return <LocaleContext.Provider value={preferences.language}><div className="app" dir={directionFor(preferences.language)} data-theme={displayTheme} data-shared-theme={shared ? '' : undefined} data-skin={studioLayout ? 'blurple-studio' : undefined}
    style={{
      ...(preferences.theme === 'custom' ? themeVariables(preferences.customTheme ?? template) : {}),
      ...(shared && sharedMode ? sharedThemeVariables(shared, sharedMode) : {}),
      '--ui-scale': preferences.uiScale / 100,
    } as CSSProperties}>
    {!projectId && <header className="topbar">
      <h1>Mein Kartenarchiv</h1>
    </header>}
    {error && <div className="notice" role="alert">{displayFailure(t, error)} <button onClick={() => setError('')}>{t("Schließen")}</button></div>}
    {!projectId ? <main className="project-start" aria-label={t("Projektübersicht")}>
      <ProjectPanel key={projectRefresh} selected={projectId} onSelect={selectProject} />
    </main> : <>
      <div className="archive-heading">
        <h1>Mein Kartenarchiv</h1>
        <p>{projectName}</p>
      </div>
      <main className="workspace" data-tab={tab} data-details={!!selectedPoint}>
      <aside className="projects" aria-label={t("Projektinhalte")} inert={!!selectedPoint}>
        {studioLayout && <nav className="studio-rail" aria-label={t('Schnellzugriff','Quick access','Accès rapide','Acceso rápido','Accesso rapido','Acesso rápido')}>
          <button type="button" aria-label={l('Zur Projektübersicht')} title={l('Zur Projektübersicht')} onClick={() => selectProject('')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="M3 7h6l2 2h10v10H3zM3 7V5h7l2 2h7v2" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" aria-label={settingsLabel} title={settingsLabel} onClick={() => setShowSettings(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              <path d="M8 5v4m8 1v4m-6 1v4" strokeWidth="2.75" strokeLinecap="round"/>
            </svg>
          </button>
        </nav>}
        <div className="studio-project-group">
        <button className="project-back" onClick={() => selectProject('')}>{l('Zur Projektübersicht')}</button>
        <div className="category-card category-heading">
          <h2>{l('Kategorien')}</h2>
          <button type="button" className="category-menu" aria-label={l('Neue Kategorie')}
            aria-expanded={creatingCategory} onClick={() => setCreatingCategory(open => !open)}>+</button>
        </div>
        {creatingCategory && <div className="category-card">
          <CategoryEditor key={projectId} projectId={projectId} categories={categories} onSave={category => {
            setCategories(current => [...current, category])
            setCreatingCategory(false)
          }} />
        </div>}
        <div className="category-order">
          <select aria-label={t("Kategorien sortieren")} value={order.categories} onChange={event => saveOrder({
            ...order, categories: event.target.value as CategoryOrder,
          })}>
            <option value="manual">{t("Manuell sortiert")}</option>
            <option value="name">{t("Name (A–Z)")}</option>
            <option value="name-desc">{t("Name (Z–A)")}</option>
            <option value="id">ID</option>
            <option value="count">{t("Anzahl der GPS-Punkte (absteigend)")}</option>
            <option value="count-asc">{t("Anzahl der GPS-Punkte (aufsteigend)")}</option>
          </select>
        </div>
        {renderCategories()}
        </div>
      </aside>
      <section className="map-panel" aria-label={t("Kartenansicht")}>
        <div className="map-searches">
            <PointSearch key={projectId} points={points} categories={categories}
              onPick={jumpToPoint} />
            <PlaceSearch online={online} onPick={place => setTarget({ ...place })} />
        </div>
        <Suspense fallback={<p className="hint" role="status">{t("Karte wird geladen …")}</p>}>
          {view && <ArchiveMap key={projectId} view={view} online={online} onMove={changeView} target={target} points={projectVisible ? [...grouped.values()].flatMap(({ category, points }) =>
            points.filter(point => category.visible !== false && point.visible !== false).map(point => ({
              ...point, color: category.color, icon: category.icon, clustered: category.clustered,
            }))) : []} placing={placing} onPoint={choosePoint} clusterRadius={preferences.clusterRadius} onMovePoint={movePoint} loadPointPhotos={loadPointPhotos}
            selectedId={selectedPoint?.id ?? ''} onSelect={setSelectedId} onClearSelection={closeDetails}
            onTogglePoint={() => setPlacing(current => !current)} onMoveVertex={moveVertex}
            onGeometry={(vertices, kind) => { setEditingPoint(null); setPosition({ ...vertices[0], vertices, kind }) }}
            homeActions={<>
              <button onClick={() => {
                const destination = home ?? defaultHome
                goTo(destination.lat, destination.lng, 'Home', destination.zoom)
              }}>go Home</button>
              <button disabled={homePending} onClick={() => void saveHome()}>
                Set Home
              </button>
            </>}
            onEdit={id => {
              const point = points.find(item => item.id === id)
              if (point) editPoint(point)
            }} />}
        </Suspense>
      </section>
      <aside className="object-sidebar" aria-label={t("Objektdetails")} inert={!selectedPoint}>
        {selectedPoint && <>
          <header className="object-sidebar-heading">
            <h2>{selectedPoint.name}</h2>
            <button type="button" aria-label={t("Objektdetails schließen")} onClick={closeDetails}>×</button>
          </header>
          <div className="object-sidebar-content">
            <p className="hint">{categories.find(category => category.id === selectedPoint.categoryId)?.name}</p>
            <PointDetails point={selectedPoint} />
            <div className="actions">
              <button onClick={() => editPoint(selectedPoint)}>{l("Bearbeiten")}</button>
              <button disabled={visibilityPending} onClick={() => void togglePoint(selectedPoint)}>
                {selectedPoint.visible === false ? l("Punkt einblenden") : l("Punkt ausblenden")}
              </button>
              <button className="danger" disabled={deletingPoint} onClick={() => void deletePoint(selectedPoint)}>
                {t("Punkt löschen")}
              </button>
            </div>
          </div>
        </>}
      </aside>
    </main>
    <nav className="mobile-nav" aria-label={t("Ansicht")}>
      <button aria-pressed={tab === 'map'} onClick={() => setTab('map')}>{l("Karte")}</button>
      <button aria-pressed={tab === 'projects'} onClick={() => { closeDetails(); setTab('projects') }}>{l("Punkte und Kategorien")}</button>
    </nav>
    </>}
    {position && projectId && <PointEditor position={position} projectId={projectId} categories={categories} point={editingPoint ?? undefined} onDelete={editingPoint ? () => deletePoint(editingPoint) : undefined}
      onDiscard={() => setPosition(null)}
      onSave={point => {
        setPoints(current => current.some(item => item.id === point.id)
          ? current.map(item => item.id === point.id ? point : item) : [...current, point])
        if (!categories.some(category => category.id === point.categoryId)) {
          archivePoints.read(point.projectId).then(result => {
            if (activeProject.current === point.projectId) setCategories(result.categories)
          }).catch(() => setError('Die Kategorien konnten nicht geladen werden.'))
        }
        setPosition(null)
      }} />}
    {update && <div className="notice" role="status">{t("Ein Update ist verfügbar.")}
      <button onClick={() => {
        if (!document.querySelector('dialog[open]') &&
            window.confirm(t("Die App wird neu geladen. Update jetzt installieren?"))) {
          update().catch(() => setError('Das Update konnte nicht angewendet werden.'))
        }
      }}>{t("Aktualisieren")}</button>
    </div>}

    <footer className="app-footer">
      <div className="footer-map-status">
        {projectId && view && <span>{t("Zoom")} {view.zoom}</span>}
        <span className="connection-light" data-online={online} role="status" title={online ? t('Online') : t('Offline')}>
          <span className="connection-text">{online ? t('Online') : t('Offline')}</span>
        </span>
      </div>
      <button className="footer-settings" onClick={() => setShowSettings(true)}>⚙ {t('Einstellungen','Settings','Paramètres','Ajustes','Impostazioni','Configurações')}</button>
    </footer>
    {showSettings && <PreferencesPanel requestPassword={requestPassword} activeProjectId={projectId} value={preferences} onChange={changePreferences}
      source={view?.source ?? defaultView.source} onSource={source => changeView({ source })} version={version}
      onClose={() => setShowSettings(false)} onImport={() => {
        setProjectRefresh(current => current + 1)
        if (projectId) void refreshProject(projectId).catch(() => setError('Projektdaten konnten nicht geladen werden.'))
      }} />}
    {passwordDialog && <ArchivePasswordDialog mode={passwordDialog.mode} onClose={password => {
      passwordDialog.resolve(password)
      setPasswordDialog(null)
    }} />}
  </div></LocaleContext.Provider>
}
