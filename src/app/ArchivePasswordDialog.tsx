import { useEffect, useRef, useState } from 'react'

export type PasswordRequest = (mode: 'export' | 'import') => Promise<string | undefined>

export function ArchivePasswordDialog({ mode, onClose }: {
  mode: 'export' | 'import'
  onClose: (password?: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [protect, setProtect] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return <dialog ref={dialog} aria-labelledby="archive-password-title" onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <form onSubmit={event => {
      event.preventDefault()
      if (mode === 'export' && !protect) { onClose(''); return }
      const fields = new FormData(event.currentTarget)
      const password = String(fields.get('password') ?? '')
      if (mode === 'export' && password !== fields.get('confirmation')) {
        setError('Die Passwörter stimmen nicht überein.')
        return
      }
      onClose(password)
    }}>
      <h2 id="archive-password-title">{mode === 'export' ? 'Export schützen' : 'Archiv entsperren'}</h2>
      {mode === 'export' && <label className="checkbox">
        <input type="checkbox" checked={protect} onChange={event => {
          setProtect(event.target.checked)
          setError('')
        }} /> Mit Passwort verschlüsseln
      </label>}
      {(protect || mode === 'import') && <>
        <label>Passwort<input type="password" name="password" autoComplete={mode === 'export' ? 'new-password' : 'off'}
          required minLength={mode === 'export' ? 12 : undefined} maxLength={256} /></label>
        {mode === 'export' && <>
          <label>Passwort wiederholen<input type="password" name="confirmation" autoComplete="new-password" required maxLength={256} /></label>
          <p>Mindestens 12 Zeichen. Ohne das Passwort lässt sich dieses Archiv nicht öffnen.</p>
        </>}
      </>}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" onClick={() => onClose()}>Abbrechen</button>
        <button className="primary">{mode === 'export' ? 'Exportieren' : 'Entsperren'}</button>
      </div>
    </form>
  </dialog>
}
