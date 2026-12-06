import type { CustomTheme } from '../themes/custom.ts'
import type { ThemeEntry } from '../themes/shared.ts'
import type { CanvaThemeId } from '../themes/canva.ts'
import { createContext, useContext } from 'react'
import { messages } from './translations.ts'
import { indonesian } from './translations-id.ts'

export const languages = { de: 'Deutsch', en: 'English', 'zh-CN': '简体中文', hi: 'हिन्दी', es: 'Español', ar: 'العربية',
  fr: 'Français', bn: 'বাংলা', pt: 'Português', id: 'Bahasa Indonesia', ru: 'Русский', it: 'Italiano' }
export type Locale = keyof typeof languages
export const themes = ['system', 'dark', 'light', 'custom', 'shared'] as const
export const uiScales = [50, 75, 90, 100] as const
export type Preferences = { language: Locale; theme: (typeof themes)[number] | CanvaThemeId; clusterRadius: number; customTheme?: CustomTheme; sharedThemes: ThemeEntry[]; activeSharedThemeId?: string; paletteMode?: 'light' | 'dark'; uiScale: (typeof uiScales)[number] }
export const maxClusterRadius = 420
export const defaults: Preferences = { language: 'de', theme: 'system', clusterRadius: 48, sharedThemes: [], uiScale: 90 }
export const LocaleContext = createContext<Locale>('de')
export function textFor(language: Locale) {
  return (de: string, en?: string, fr?: string, es?: string, it?: string, pt?: string) => {
    const prior: Partial<Record<Locale, string>> = { de, en, fr, es, it, pt }
    if (language === 'id') return Object.hasOwn(indonesian, de) ? indonesian[de] : de
    const entry = Object.hasOwn(messages, de) ? messages[de] : undefined
    return entry?.[language] ?? prior[language] ?? de
  }
}
export function useText() { return textFor(useContext(LocaleContext)) }
export function directionFor(language: Locale) { return language === 'ar' ? 'rtl' : 'ltr' }
export function displayFailure(t: ReturnType<typeof textFor>, failure: string) {
  const localized = t(failure)
  return t('Sprache', 'Language', 'Langue', 'Idioma', 'Lingua', 'Idioma') === 'Sprache' || localized !== failure
    ? localized : t('Vorgang fehlgeschlagen.')
}


const labels = {
  "Projekte": [
    "Projects",
    "Projets",
    "Proyectos",
    "Progetti",
    "Projetos"
  ],
  "Neues Projekt": [
    "New project",
    "Nouveau projet",
    "Nuevo proyecto",
    "Nuovo progetto",
    "Novo projeto"
  ],
  "Kartenarchiv öffnen": [
    "Open map archive",
    "Ouvrir la carte",
    "Abrir mapa",
    "Apri mappa",
    "Abrir mapa"
  ],
  "Zur Projektübersicht": [
    "Back to projects",
    "Retour aux projets",
    "Volver a proyectos",
    "Torna ai progetti",
    "Voltar aos projetos"
  ],
  "Karte": [
    "Map",
    "Carte",
    "Mapa",
    "Mappa",
    "Mapa"
  ],
  "Kartenquelle": [
    "Map source",
    "Fond de carte",
    "Fuente del mapa",
    "Fonte mappa",
    "Fonte do mapa"
  ],
  "Kategorien": [
    "Categories",
    "Catégories",
    "Categorías",
    "Categorie",
    "Categorias"
  ],
  "Neue Kategorie": [
    "New category",
    "Nouvelle catégorie",
    "Nueva categoría",
    "Nuova categoria",
    "Nova categoria"
  ],
  "Kategorie bearbeiten": [
    "Edit category",
    "Modifier la catégorie",
    "Editar categoría",
    "Modifica categoria",
    "Editar categoria"
  ],
  "Kategorie anlegen": [
    "Create category",
    "Créer la catégorie",
    "Crear categoría",
    "Crea categoria",
    "Criar categoria"
  ],
  "Kategorie speichern": [
    "Save category",
    "Enregistrer la catégorie",
    "Guardar categoría",
    "Salva categoria",
    "Guardar categoria"
  ],
  "Neuer Punkt": [
    "New point",
    "Nouveau point",
    "Nuevo punto",
    "Nuovo punto",
    "Novo ponto"
  ],
  "Punkt bearbeiten": [
    "Edit point",
    "Modifier le point",
    "Editar punto",
    "Modifica punto",
    "Editar ponto"
  ],
  "Punkt speichern": [
    "Save point",
    "Enregistrer le point",
    "Guardar punto",
    "Salva punto",
    "Guardar ponto"
  ],
  "Punkte und Kategorien": [
    "Points and categories",
    "Points et catégories",
    "Puntos y categorías",
    "Punti e categorie",
    "Pontos e categorias"
  ],
  "Name": [
    "Name",
    "Nom",
    "Nombre",
    "Nome",
    "Nome"
  ],
  "Beschreibung": [
    "Description",
    "Description",
    "Descripción",
    "Descrizione",
    "Descrição"
  ],
  "Infos": [
    "Notes",
    "Notes",
    "Notas",
    "Note",
    "Notas"
  ],
  "Kategorie": [
    "Category",
    "Catégorie",
    "Categoría",
    "Categoria",
    "Categoria"
  ],
  "Ohne Kategorie": [
    "Uncategorized",
    "Sans catégorie",
    "Sin categoría",
    "Senza categoria",
    "Sem categoria"
  ],
  "Farbe": [
    "Color",
    "Couleur",
    "Color",
    "Colore",
    "Cor"
  ],
  "Bilder": [
    "Photos",
    "Photos",
    "Fotos",
    "Foto",
    "Fotos"
  ],
  "Abbrechen": [
    "Cancel",
    "Annuler",
    "Cancelar",
    "Annulla",
    "Cancelar"
  ],
  "Bearbeiten": [
    "Edit",
    "Modifier",
    "Editar",
    "Modifica",
    "Editar"
  ],
  "Speichern": [
    "Save",
    "Enregistrer",
    "Guardar",
    "Salva",
    "Guardar"
  ],
  "Aktiv": [
    "Active",
    "Actifs",
    "Activos",
    "Attivi",
    "Ativos"
  ],
  "Archiviert": [
    "Archived",
    "Archivés",
    "Archivados",
    "Archiviati",
    "Arquivados"
  ],
  "Suchen": [
    "Search",
    "Rechercher",
    "Buscar",
    "Cerca",
    "Pesquisar"
  ],
  "Ort oder Adresse": [
    "Place or address",
    "Lieu ou adresse",
    "Lugar o dirección",
    "Luogo o indirizzo",
    "Local ou endereço"
  ],
  "Zu Home": [
    "Go home",
    "Aller à l’accueil",
    "Ir a inicio",
    "Vai a casa",
    "Ir para casa"
  ],
  "Home setzen": [
    "Set home",
    "Définir l’accueil",
    "Definir inicio",
    "Imposta casa",
    "Definir casa"
  ],
  "Home neu setzen": [
    "Reset home",
    "Redéfinir l’accueil",
    "Cambiar inicio",
    "Reimposta casa",
    "Redefinir casa"
  ],
  "Punkte auf der Karte gruppieren": [
    "Cluster map points",
    "Regrouper les points",
    "Agrupar puntos",
    "Raggruppa punti",
    "Agrupar pontos"
  ],
  "Projekt ausblenden": [
    "Hide project",
    "Masquer le projet",
    "Ocultar proyecto",
    "Nascondi progetto",
    "Ocultar projeto"
  ],
  "Projekt einblenden": [
    "Show project",
    "Afficher le projet",
    "Mostrar proyecto",
    "Mostra progetto",
    "Mostrar projeto"
  ],
  "Punkt ausblenden": [
    "Hide point",
    "Masquer le point",
    "Ocultar punto",
    "Nascondi punto",
    "Ocultar ponto"
  ],
  "Punkt einblenden": [
    "Show point",
    "Afficher le point",
    "Mostrar punto",
    "Mostra punto",
    "Mostrar ponto"
  ],
  "Auf Karte zeigen": [
    "Show on map",
    "Afficher sur la carte",
    "Mostrar en el mapa",
    "Mostra sulla mappa",
    "Mostrar no mapa"
  ]
} as const
export function useLabel() { return labelFor(useContext(LocaleContext)) }
export function labelFor(language: Locale) {
  const t = textFor(language)
  return (key: keyof typeof labels) => t(key, ...labels[key])
}
