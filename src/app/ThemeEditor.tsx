import { useEffect, useRef, useState } from 'react'
import { isThemeColor, readTheme, template, themeVariables } from '../themes/custom.ts'
import type { CustomTheme } from '../themes/custom.ts'
import { useLabel, useText } from './preferences.ts'

type Props = {
  colors?: CustomTheme
  onSave: (colors: CustomTheme) => void
  onClose: () => void
}

export function ThemeEditor({ colors = template, onSave, onClose }: Props) {
  const t = useText()
  const l = useLabel()
  const modal = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(colors)
  const labels = {
    background: t('Hintergrund', 'Background', 'Arrière-plan', 'Fondo', 'Sfondo', 'Fundo'),
    surface: t('Leisten und Dialoge', 'Panels and dialogs', 'Panneaux et fenêtres', 'Paneles y diálogos', 'Pannelli e finestre', 'Painéis e diálogos'),
    text: t('Haupttext', 'Main text', 'Texte principal', 'Texto principal', 'Testo principale', 'Texto principal'),
    muted: t('Hinweise', 'Hints', 'Indications', 'Indicaciones', 'Suggerimenti', 'Dicas'),
    line: t('Rahmen und Linien', 'Borders and lines', 'Bordures et lignes', 'Bordes y líneas', 'Bordi e linee', 'Bordas e linhas'),
    raised: t('Felder und Schaltflächen', 'Fields and buttons', 'Champs et boutons', 'Campos y botones', 'Campi e pulsanti', 'Campos e botões'),
    primary: t('Akzentfarbe', 'Accent color', 'Couleur d’accent', 'Color de acento', 'Colore di accento', 'Cor de destaque'),
    focus: t('Tastaturfokus', 'Keyboard focus', 'Focus clavier', 'Foco del teclado', 'Focus tastiera', 'Foco do teclado'),
    error: t('Fehlertext', 'Error text', 'Texte d’erreur', 'Texto de error', 'Testo di errore', 'Texto de erro'),
  }
  const keys = Object.keys(labels) as (keyof CustomTheme)[]
  const preview = { ...colors }
  for (const key of keys) {
    if (isThemeColor(draft[key])) preview[key] = draft[key]
  }
  const hexHint = t('Format: #RRGGBB', 'Format: #RRGGBB', 'Format : #RRGGBB', 'Formato: #RRGGBB', 'Formato: #RRGGBB', 'Formato: #RRGGBB')

  useEffect(() => { modal.current?.showModal() }, [])

  function close() {
    modal.current?.close()
    onClose()
  }

  function changeColor(key: keyof CustomTheme, value: string) {
    setDraft(current => ({ ...current, [key]: value }))
  }

  return <dialog ref={modal} className="editor-dialog theme-editor" aria-labelledby="theme-editor-title"
    onCancel={event => {
      event.preventDefault()
      event.stopPropagation()
      close()
    }}>
    <header className="editor-header">
      <h2 id="theme-editor-title">{t("Theme Editor")}</h2>
      <button type="button" className="dialog-close" onClick={close} aria-label={l('Abbrechen')}>×</button>
    </header>
    <form className="editor-scroll" onSubmit={event => {
      event.preventDefault()
      const palette = readTheme(draft)
      modal.current?.close()
      onSave(palette)
    }}>
      <div className="theme-preview" style={themeVariables(preview)}>
        <h3>{t('Vorschau', 'Preview', 'Aperçu', 'Vista previa', 'Anteprima', 'Prévia')}</h3>
        <div className="theme-preview-body">
          <strong>Mein Kartenarchiv</strong>
          <small>{labels.muted}</small>
          <div className="theme-preview-actions" aria-hidden="true">
            <span>{l('Kategorien')}</span>
            <span>{l('Speichern')}</span>
          </div>
          <small>{labels.error}</small>
        </div>
      </div>
      <p className="hint" id="theme-color-format">{hexHint}</p>
      <div className="theme-color-list">
        {keys.map(key => <div className="theme-color-row" key={key}>
          <label htmlFor={'theme-hex-' + key}>{labels[key]}</label>
          <input type="color" value={preview[key].toLowerCase()} aria-label={t('Farbwähler', 'Color picker', 'Sélecteur de couleur', 'Selector de color', 'Selettore colore', 'Seletor de cor') + ' · ' + labels[key]}
            onChange={event => changeColor(key, event.target.value)} />
          <input id={'theme-hex-' + key} type="text" value={draft[key]} required maxLength={7}
            pattern="#[0-9a-fA-F]{6}" title={hexHint} aria-describedby="theme-color-format"
            spellCheck={false} autoComplete="off" onChange={event => changeColor(key, event.target.value)} />
        </div>)}
      </div>
      <div className="actions">
        <button type="button" onClick={() => setDraft(template)}>
          {t('Standardfarben laden', 'Load default colors', 'Charger les couleurs par défaut', 'Cargar colores predeterminados', 'Carica colori predefiniti', 'Carregar cores padrão')}
        </button>
        <button type="button" onClick={close}>{l('Abbrechen')}</button>
        <button className="primary" type="submit">{l('Speichern')}</button>
      </div>
    </form>
  </dialog>
}
