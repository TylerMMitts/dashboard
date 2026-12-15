import { useSyncExternalStore } from 'react'

/**
 * The installed, offline copy. In a built app, sw.js (written by vite.config.ts) keeps every file on the device, so the
 * app opens with no network and no computer. `npm run dev` never registers it. A new version downloads in the
 * background and waits; the page shows a notice and switches only when asked.
 */

let waiting: ServiceWorker | null = null
const listeners = new Set<() => void>()
const changed = () => listeners.forEach((l) => l())

export function startOffline(): void {
  // Ask the browser not to clear this app's data when the device is short on space, or (on an iPad) after weeks unused.
  void navigator.storage?.persist?.().catch(() => false)
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // Works only over https or on localhost; elsewhere the app still runs, just not offline.
  navigator.serviceWorker
    .register('./sw.js')
    .then((registration) => {
      const watch = (worker: ServiceWorker | null) => {
        if (!worker) return
        const check = () => {
          // "installed" with a page already controlled = an update, not the first install.
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            waiting = worker
            changed()
          }
        }
        worker.addEventListener('statechange', check)
        check()
      }
      watch(registration.waiting)
      registration.addEventListener('updatefound', () => watch(registration.installing))
      // Look for a new version now and then while the app stays open.
      setInterval(() => void registration.update().catch(() => {}), 60 * 60 * 1000)
    })
    .catch((error: unknown) => console.error('Could not set up the offline copy', error))
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return
    reloading = true
    location.reload()
  })
}

/** Whether a new version has downloaded and is waiting. */
export const useUpdateReady = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => waiting !== null,
  )

/** Switches to the waiting version; the page reloads when it takes over. */
export function switchVersion(): void {
  waiting?.postMessage('switch-version')
}
