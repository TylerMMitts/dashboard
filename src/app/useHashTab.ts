import { useSyncExternalStore } from 'react'
import { paramFromHash, tabFromHash, type TabId } from './tabs'

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

/** The URL hash is the single source of truth for the active tab, so back/forward and links work. */
export function useHashTab(): TabId {
  return useSyncExternalStore(subscribe, () => tabFromHash(window.location.hash))
}

export function useHashParam(): string | undefined {
  return useSyncExternalStore(subscribe, () => paramFromHash(window.location.hash))
}
