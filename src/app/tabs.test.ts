import { describe, expect, it } from 'vitest'
import { pathFromHash, TABS, tabFromHash } from './tabs'

describe('tabFromHash', () => {
  it('resolves every tab from its own link', () => {
    for (const tab of TABS) expect(tabFromHash(`#/${tab.id}`)).toBe(tab.id)
  })

  it('ignores deeper path segments', () => {
    expect(tabFromHash('#/notes/some-note-id')).toBe('notes')
    expect(pathFromHash('#/notes/folder/abc')).toBe('folder/abc')
    expect(pathFromHash('#/notes')).toBe('')
  })

  it('falls back to the dashboard', () => {
    expect(tabFromHash('')).toBe('dashboard')
    expect(tabFromHash('#/nope')).toBe('dashboard')
  })
})
