import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { Ink } from './ink'
import type { Folder, Note } from './types'

/** Every note, most recently written first. Undefined while loading. */
export function useNotes(): Note[] | undefined {
  return useLiveQuery(async () => (await db.notes.toArray()).sort((a, b) => b.updatedAt - a.updatedAt))
}

/** Every folder in display order: each top-level folder followed by its subfolders. */
export function useFolders(): Folder[] | undefined {
  return useLiveQuery(async () => {
    const all = (await db.folders.toArray()).sort((a, b) => a.name.localeCompare(b.name))
    return all
      .filter((folder) => folder.parentId === null)
      .flatMap((top) => [top, ...all.filter((folder) => folder.parentId === top.id)])
  })
}

/** A note's handwriting: undefined while loading, null if it has none. */
export function useInk(noteId: string): Ink | null | undefined {
  return useLiveQuery(async () => (await db.ink.get(noteId)) ?? null, [noteId])
}
