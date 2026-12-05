import { useText, useLabel } from './preferences.ts'
import { useState } from 'react'
import type { Category, Point } from '../core/contracts/point.ts'

export function PointSearch({ points, categories, onPick }: {
  points: Point[]; categories: Category[]; onPick: (point: Point) => void
}) {
  const t = useText()
  const l = useLabel()
  const [query, setQuery] = useState('')
  const term = query.trim().toLocaleLowerCase()
  const matches = term ? points.filter(point =>
    [point.name, point.description, point.notes, ...point.tags].some(value =>
      value.toLocaleLowerCase().includes(term))) : []
  const names = new Map(categories.map(category => [category.id, category.name]))

  return <div className="point-search" role="search" aria-label={t("GPS-Punktsuche")}
    onKeyDown={event => { if (event.key === 'Escape') setQuery('') }}>
    <input type="search" aria-label={t("GPS-Punkte suchen")} placeholder={t("GPS-Punkte suchen")}
      value={query} onChange={event => setQuery(event.target.value)} />
    {term && <div className="point-search-results">
      {!matches.length ? <p role="status">{t("Keine GPS-Punkte gefunden.")}</p> : <ul>
        {matches.map(point => <li key={point.id}><button type="button" onClick={() => {
          onPick(point)
          setQuery('')
        }}>{point.name} · {names.get(point.categoryId) ?? l('Ohne Kategorie')}</button></li>)}
      </ul>}
    </div>}
  </div>
}
