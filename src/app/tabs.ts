/** The six tabs, in display order. Adding a tab = add it here and in TAB_VIEWS (App.tsx). */
export const TABS = [
  { id: 'dashboard', label: 'Dashboard', short: 'Home' },
  { id: 'calendar', label: 'Calendar', short: 'Calendar' },
  { id: 'notes', label: 'Notes', short: 'Notes' },
  { id: 'claude', label: 'Claude', short: 'Claude' },
  { id: 'grad', label: 'Grad School', short: 'Grad' },
  { id: 'game', label: 'Game', short: 'Game' },
] as const

export type TabId = (typeof TABS)[number]['id']

/** Map a location hash ("#/notes") to a tab. Unknown or empty hashes fall back to the dashboard. */
export function tabFromHash(hash: string): TabId {
  const id = hash.replace(/^#\/?/, '').split('/')[0]
  return TABS.find((tab) => tab.id === id)?.id ?? 'dashboard'
}
