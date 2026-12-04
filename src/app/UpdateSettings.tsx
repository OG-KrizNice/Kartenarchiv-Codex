import { useState } from 'react'
import { checkForUpdate } from '../modules/updates/index.ts'

const repository = 'OG-KrizNice/Kartenarchiv-Codex'

export function UpdateSettings({ version }: { version?: string }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [update, setUpdate] = useState<Awaited<ReturnType<typeof checkForUpdate>>>()

  async function check() {
    setBusy(true)
    setStatus('')
    setUpdate(undefined)
    try {
      const found = await checkForUpdate(repository, version ?? '')
      setUpdate(found)
      if (!found) setStatus('Kein neueres passendes Paket gefunden.')
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : 'Updateprüfung fehlgeschlagen.')
    } finally { setBusy(false) }
  }

  return <section className="settings-fields" aria-label="Updates">
    <h3>Updates</h3>
    <button disabled={busy} onClick={() => void check()}>{busy ? 'Suche nach Updates …' : 'Update'}</button>
    {update && <a href={update.url} target="_blank" rel="noreferrer">Version {update.version} herunterladen</a>}
    {status && <p role="status">{status}</p>}
  </section>
}
