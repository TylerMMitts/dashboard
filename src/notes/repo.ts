import { db } from '../db/db'
import { newId } from '../db/newId'
import { DEFAULT_STYLE, type NoteStyle } from './style'
import type { Ink } from './ink'
import type { Folder, Note } from './types'

/** All note and folder writes go through this file. Views read with the hooks in useNotes.ts. */

/** The closest default wins: the folder, its parent folder, the app-wide default, then the built-in one. */
export async function defaultStyleFor(folderId: string | null): Promise<NoteStyle> {
  const folder = folderId ? await db.folders.get(folderId) : undefined
  const parent = folder?.parentId ? await db.folders.get(folder.parentId) : undefined
  const app = await db.settings.get('defaultNoteStyle')
  return { ...DEFAULT_STYLE, ...(folder?.defaultStyle ?? parent?.defaultStyle ?? app?.value) }
}

/** New notes get their own copy of the default, so changing a default later never restyles them. */
export async function createNote(folderId: string | null): Promise<string> {
  const id = newId()
  const now = Date.now()
  const style = await defaultStyleFor(folderId)
  await db.notes.add({ id, title: '', body: '', folderId, style, createdAt: now, updatedAt: now })
  return id
}

export async function updateNote(
  id: string,
  change: Partial<Pick<Note, 'title' | 'body' | 'folderId' | 'style'>> & { ink?: Omit<Ink, 'noteId'> },
): Promise<void> {
  const { ink, ...fields } = change
  // Filing or restyling a note isn't writing, so it doesn't move the note to the top of the list.
  const edited = 'title' in change || 'body' in change || ink !== undefined
  await db.transaction('rw', db.notes, db.ink, async () => {
    const found = await db.notes.update(id, edited ? { ...fields, updatedAt: Date.now() } : fields)
    // `found` is 0 if the note was deleted meanwhile: don't leave an orphaned drawing behind.
    if (ink && found) await db.ink.put({ noteId: id, ...ink })
  })
}

export async function deleteNote(id: string): Promise<void> {
  await db.transaction('rw', db.notes, db.ink, async () => {
    await db.notes.delete(id)
    await db.ink.delete(id)
  })
}

export async function createFolder(name: string, parentId: string | null): Promise<string> {
  const id = newId()
  await db.folders.add({ id, name: name.trim(), parentId, defaultStyle: null, createdAt: Date.now() })
  return id
}

export async function updateFolder(
  id: string,
  change: Partial<Pick<Folder, 'name' | 'defaultStyle'>>,
): Promise<void> {
  await db.folders.update(id, change)
}

/** Never deletes notes: they, and any subfolders, move up to where this folder was. */
export async function deleteFolder(id: string): Promise<void> {
  await db.transaction('rw', db.folders, db.notes, async () => {
    const folder = await db.folders.get(id)
    if (!folder) return
    await db.notes.where('folderId').equals(id).modify({ folderId: folder.parentId })
    await db.folders.filter((f) => f.parentId === id).modify({ parentId: null })
    await db.folders.delete(id)
  })
}

export async function setAppDefaultStyle(style: NoteStyle): Promise<void> {
  await db.settings.put({ key: 'defaultNoteStyle', value: style })
}
