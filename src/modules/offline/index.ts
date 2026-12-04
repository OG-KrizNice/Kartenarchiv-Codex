import { useSyncExternalStore } from 'react'

function subscribe(notify: () => void) {
  window.addEventListener('online', notify)
  window.addEventListener('offline', notify)
  return () => {
    window.removeEventListener('online', notify)
    window.removeEventListener('offline', notify)
  }
}

export function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine)
}

export async function registerOffline(onUpdate: (apply: () => Promise<void>) => void, onError: () => void) {
  if (!import.meta.env.PROD) return
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    onError()
    return
  }
  const { registerSW } = await import('virtual:pwa-register')
  const apply = registerSW({ onNeedRefresh: () => onUpdate(() => apply(true)), onRegisterError: onError })
}

