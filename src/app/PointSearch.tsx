import { useState } from 'react'
import type { Category, Point } from '../core/contracts/point.ts'

export function PointSearch({ points, categories, onPick }: {
  points: Point[]; categories: Category[]; onPick: (point: Point) => void
}) {
  const [query, setQuery] = useState('')
  const term = query.trim().toLocaleLowerCase()
  const matches = term ? points.filter(point =>
    [point.name, point.description, point.notes, ...point.tags].some(value =>
      value.toLocaleLowerCase().includes(term))) : []
  const names = new Map(categories.map(category => [category.id, category.name]))

  return <div className="point-search" role="search" aria-label="GPS-Punktsuche"
    onKeyDown={event => { if (event.key === 'Escape') setQuery('') }}>
    <input type="search" aria-label="GPS-Punkte suchen" placeholder="GPS-Punkte suchen"
      value={query} onChange={event => setQuery(event.target.value)} />
    {term && <div className="point-search-results">
      {!matches.length ? <p role="status">Keine GPS-Punkte gefunden.</p> : <ul>
        {matches.map(point => <li key={point.id}><button type="button" onClick={() => {
          onPick(point)
          setQuery('')
        }}>{point.name} · {names.get(point.categoryId) ?? 'Ohne Kategorie'}</button></li>)}
      </ul>}
    </div>}
  </div>
}
