import { useText, displayFailure } from './preferences.ts'
import { useState } from 'react'
import { checkForUpdate } from '../modules/updates/index.ts'

const repository = 'OG-KrizNice/Kartenarchiv-Codex'

export function UpdateSettings({ version }: { version?: string }) {
  const t = useText()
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
      if (!found) setStatus(t("Kein neueres passendes Paket gefunden."))
    } catch (reason) {
      setStatus(reason instanceof Error ? displayFailure(t, reason.message) : t('Updateprüfung fehlgeschlagen.'))
    } finally { setBusy(false) }
  }

  return <section className="settings-fields" aria-label={t("Updates")}>
    <h3>{t("Updates")}</h3>
    <button disabled={busy} onClick={() => void check()}>{busy ? t("Suche nach Updates …") : t("Update")}</button>
    {update && <a href={update.url} target="_blank" rel="noreferrer">{t('Version {version} herunterladen').replace('{version}', () => update.version)}</a>}
    {update?.windowsUrl && <a href={update.windowsUrl} target="_blank" rel="noreferrer">{t('Windows-EXE herunterladen')}</a>}
    {update?.checksumsUrl && <a href={update.checksumsUrl} target="_blank" rel="noreferrer">{t('Prüfsummen (SHA-256)')}</a>}
    {status && <p role="status">{status}</p>}
  </section>
}
