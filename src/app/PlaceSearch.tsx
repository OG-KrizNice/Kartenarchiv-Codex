import { useLabel, useText } from './preferences.ts'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { searchPlaces } from '../modules/search/index.ts'
import type { Place } from '../modules/search/index.ts'

export function PlaceSearch({ online, onPick }: { online: boolean; onPick: (place: Place) => void }) {
  const l = useLabel()
  const t = useText()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[]>([])
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const request = useRef<AbortController | null>(null)
  const lastRequest = useRef(0)
  useEffect(() => () => request.current?.abort(), [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!online || request.current || !query.trim() || Date.now() - lastRequest.current < 1000) return
    const controller = new AbortController()
    request.current = controller
    lastRequest.current = Date.now()
    setBusy(true)
    setResults([])
    setStatus(t("Suche läuft …"))
    try {
      const places = await searchPlaces(query.trim(), controller.signal)
      setResults(places)
      setStatus(places.length ? '' : t("Keine passenden Orte gefunden."))
    } catch {
      if (!controller.signal.aborted) setStatus(t("Die Ortssuche ist gerade nicht verfügbar."))
    } finally {
      request.current = null
      setBusy(false)
    }
  }

  return <div className="place-search">
    <form role="search" onSubmit={submit}>
      <input aria-label={l("Ort oder Adresse")} placeholder={l("Ort oder Adresse")} value={query}
        maxLength={200} onChange={event => setQuery(event.target.value)} />
      <button disabled={!online || busy || !query.trim()}>{l("Suchen")}</button>
    </form>
    <p role="status">{online ? status : t("Die Ortssuche benötigt Internet.")}</p>
    {results.length > 0 && <ul>{results.map((place, index) =>
      <li key={index}><button onClick={() => { onPick(place); setResults([]) }}>{place.label}</button></li>)}</ul>}
  </div>
}
