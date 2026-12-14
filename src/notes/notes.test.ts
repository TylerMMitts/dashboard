import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { hitsStroke, inkBottom, strokePath, type Stroke } from './ink'
import { createFolder, createNote, deleteFolder, deleteNote, setAppDefaultStyle, updateFolder, updateNote } from './repo'
import { searchNotes, snippet } from './search'
import { completeStyle, contrast, DEFAULT_STYLE, isReadable, PRESETS, readableTextOn } from './style'
import type { Note } from './types'

beforeEach(async () => {
  await Promise.all([db.notes.clear(), db.folders.clear(), db.settings.clear()])
})

describe('default styles', () => {
  const styleOfNewNote = async (folderId: string | null) =>
    (await db.notes.get(await createNote(folderId)))!.style.paperColor

  it('uses the closest default: folder, parent, app, built-in', async () => {
    const parent = await createFolder('School', null)
    const child = await createFolder('Stats', parent)
    expect(await styleOfNewNote(child)).toBe(DEFAULT_STYLE.paperColor)
    await setAppDefaultStyle({ ...DEFAULT_STYLE, paperColor: '#aaaaaa' })
    expect(await styleOfNewNote(child)).toBe('#aaaaaa')
    await updateFolder(parent, { defaultStyle: { ...DEFAULT_STYLE, paperColor: '#bbbbbb' } })
    expect(await styleOfNewNote(child)).toBe('#bbbbbb')
    await updateFolder(child, { defaultStyle: { ...DEFAULT_STYLE, paperColor: '#cccccc' } })
    expect(await styleOfNewNote(child)).toBe('#cccccc')
    expect(await styleOfNewNote(null)).toBe('#aaaaaa')
  })

  it('never restyles existing notes', async () => {
    const id = await createNote(null)
    await setAppDefaultStyle({ ...DEFAULT_STYLE, paperColor: '#aaaaaa' })
    expect((await db.notes.get(id))!.style.paperColor).toBe(DEFAULT_STYLE.paperColor)
  })

  it('fills in properties missing from older notes', () => {
    expect(completeStyle({ paperColor: '#123456' })).toEqual({ ...DEFAULT_STYLE, paperColor: '#123456' })
  })
})

it('deleting a folder keeps its notes and subfolders', async () => {
  const parent = await createFolder('School', null)
  const child = await createFolder('Stats', parent)
  const inChild = await createNote(child)
  const inParent = await createNote(parent)
  await deleteFolder(child)
  expect((await db.notes.get(inChild))!.folderId).toBe(parent)
  const other = await createFolder('Lab', parent)
  await deleteFolder(parent)
  expect((await db.notes.get(inParent))!.folderId).toBeNull()
  expect((await db.folders.get(other))!.parentId).toBeNull()
})

it('restyling a note does not count as editing it', async () => {
  const id = await createNote(null)
  await db.notes.update(id, { updatedAt: 1 })
  await updateNote(id, { style: DEFAULT_STYLE })
  expect((await db.notes.get(id))!.updatedAt).toBe(1)
  await updateNote(id, { body: 'hi' })
  expect((await db.notes.get(id))!.updatedAt).toBeGreaterThan(1)
})

describe('readability', () => {
  it('matches known contrast ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1)
  })

  it('ships only readable presets', () => {
    for (const preset of PRESETS) expect(isReadable(completeStyle(preset.style)), preset.name).toBe(true)
  })

  it('finds readable text for any paper, including mid grays', () => {
    for (let i = 0; i < 256; i++) {
      const gray = `#${i.toString(16).padStart(2, '0').repeat(3)}`
      expect(isReadable({ paperColor: gray, textColor: readableTextOn(gray) }), gray).toBe(true)
    }
  })
})

describe('search', () => {
  const note = (title: string, body: string) => ({ title, body }) as Note

  it('needs every word, in any order, in the title or body', () => {
    const notes = [note('Groceries', 'Milk and paper towels'), note('Paper draft', 'Intro'), note('Gym', '')]
    expect(searchNotes(notes, 'PAPER').map((n) => n.title)).toEqual(['Groceries', 'Paper draft'])
    expect(searchNotes(notes, 'intro paper').map((n) => n.title)).toEqual(['Paper draft'])
    expect(searchNotes(notes, '  ')).toHaveLength(3)
  })

  it('shows the text around a match', () => {
    expect(snippet(`${'a '.repeat(50)}needle ${'b '.repeat(50)}`, 'needle')).toContain('needle')
    expect(snippet('short', '')).toBe('short')
  })
})

describe('handwriting', () => {
  const stroke: Stroke = {
    tool: 'pen',
    color: '#000000',
    size: 4,
    points: [0, 0, 0.5, 100, 0, 0.5],
    pressure: true,
  }

  it('erases when touching the line between two points, and not beyond its reach', () => {
    expect(hitsStroke(stroke, 50, 5, 8)).toBe(true)
    expect(hitsStroke(stroke, 50, 20, 8)).toBe(false)
    expect(hitsStroke(stroke, 115, 0, 8)).toBe(false)
  })

  it('draws a closed shape, even for a single dot', () => {
    expect(strokePath(stroke)).toMatch(/^M.*Z$/)
    expect(strokePath({ ...stroke, points: [10, 10, 0.5] })).toMatch(/^M.*Z$/)
    expect(strokePath(stroke)).not.toContain('NaN')
  })

  it('finds the lowest inked point', () => {
    expect(inkBottom([stroke, { ...stroke, points: [5, 340, 0.5, 6, 20, 0.5] }])).toBe(340)
    expect(inkBottom([])).toBe(0)
  })

  it('is saved with the note and deleted with it', async () => {
    const id = await createNote(null)
    await updateNote(id, { ink: { width: 600, strokes: [stroke] } })
    expect(await db.ink.get(id)).toEqual({ noteId: id, width: 600, strokes: [stroke] })
    await deleteNote(id)
    expect(await db.ink.count()).toBe(0)
    // A late autosave after deletion must not bring the drawing back.
    await updateNote(id, { ink: { width: 600, strokes: [stroke] } })
    expect(await db.ink.count()).toBe(0)
  })
})
