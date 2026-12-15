import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/** Live reads for the Grad School tab. Undefined while loading. */

export const usePapers = () => useLiveQuery(() => db.papers.orderBy('updatedAt').reverse().toArray())

export const usePaperFolders = () => useLiveQuery(async () => (await db.paperFolders.toArray()).sort((a, b) => a.name.localeCompare(b.name)))

/** The PDF itself, null if there is none. Read once per paper, since files can be large. */
export const usePaperFile = (paperId: string) => useLiveQuery(async () => (await db.paperFiles.get(paperId))?.blob ?? null, [paperId])
