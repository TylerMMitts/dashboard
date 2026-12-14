import { describe, expect, it } from 'vitest'
import { paramFromHash, TABS, tabFromHash } from './tabs'

describe('tabFromHash', () => {
  it('resolves every tab from its own link', () => {
    for (const tab of TABS) expect(tabFromHash(`#/${tab.id}`)).toBe(tab.id)
  })

  it('ignores deeper path segments', () => {
    expect(tabFromHash('#/notes/some-note-id')).toBe('notes')
    expect(paramFromHash('#/notes/some-note-id')).toBe('some-note-id')
    expect(paramFromHash('#/notes')).toBeUndefined()
  })

  it('falls back to the dashboard', () => {
    expect(tabFromHash('')).toBe('dashboard')
    expect(tabFromHash('#/nope')).toBe('dashboard')
  })
})
