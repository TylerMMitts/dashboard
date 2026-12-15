import Dexie, { type EntityTable } from 'dexie'
import type { CalendarItem, Completion } from '../calendar/types'
import type { CanvasSettings } from '../canvas/types'
import type { ClaudeItem } from '../claude/types'
import type { Paper, PaperFile, PaperFolder } from '../papers/types'
import { toV4, toV5, type SaveV3, type SaveV4 } from '../game/logic/migrate'
import type { GameSave, Reward } from '../game/logic/types'
import type { JobApplication } from '../jobs/types'
import type { Ink } from '../notes/ink'
import type { Folder, Note, Setting } from '../notes/types'

/**
 * The single IndexedDB database. To change the schema, add a new `version(n)` block; never edit one
 * that has shipped, or existing data won't migrate. Only indexed fields are listed.
 */
export const db = new Dexie('paper-trail') as Dexie & {
  items: EntityTable<CalendarItem, 'id'>
  completions: EntityTable<Completion, 'key'>
  notes: EntityTable<Note, 'id'>
  folders: EntityTable<Folder, 'id'>
  settings: EntityTable<Setting, 'key'>
  ink: EntityTable<Ink, 'noteId'>
  game: EntityTable<GameSave, 'id'>
  rewards: EntityTable<Reward, 'key'>
  claudeItems: EntityTable<ClaudeItem, 'id'>
  papers: EntityTable<Paper, 'id'>
  paperFolders: EntityTable<PaperFolder, 'id'>
  paperFiles: EntityTable<PaperFile, 'paperId'>
  canvas: EntityTable<CanvasSettings, 'id'>
  jobs: EntityTable<JobApplication, 'id'>
}

db.version(1).stores({
  items: 'id',
  completions: 'key, itemId, date, completedAt',
})

// v2: flexible repeats (`weekdays` became `repeat`), the Trash, and notes.
db.version(2)
  .stores({
    notes: 'id, folderId',
    folders: 'id',
    settings: 'key',
  })
  .upgrade((tx) =>
    tx.table('items').toCollection().modify((item: Record<string, unknown>) => {
      const weekdays = (item.weekdays ?? []) as number[]
      item.repeat = weekdays.length > 0 ? { unit: 'week', every: 1, weekdays } : null
      item.trashedAt = null
      delete item.weekdays
    }),
  )

// v3: handwriting on notes, and the game.
db.version(3).stores({
  ink: 'noteId',
  game: 'id',
  rewards: 'key',
})

// v4: planes are kept and upgraded instead of used up; orders and the story.
db.version(4).upgrade((tx) =>
  tx
    .table('game')
    .toCollection()
    .modify((save: SaveV3, ref: { value: unknown }) => {
      ref.value = toV4(save)
    }),
)

// v5: decorations became items that can be placed by hand; planes have six parts.
db.version(5).upgrade((tx) =>
  tx
    .table('game')
    .toCollection()
    .modify((save: SaveV4, ref: { value: unknown }) => {
      ref.value = toV5(save)
    }),
)

// v6: the Claude hub's projects, chats and inbox.
db.version(6).stores({
  claudeItems: 'id, kind',
})

// v7: Grad School papers, their folders, and their PDFs (kept apart so lists never load files).
db.version(7).stores({
  papers: 'id, folderId, updatedAt',
  paperFolders: 'id',
  paperFiles: 'paperId',
})

// v8: the Canvas connection (one row). Items brought in from Canvas are ordinary calendar items with `canvas` set.
db.version(8).stores({
  canvas: 'id',
})

// v9: the Jobs tab's applications.
db.version(9).stores({
  jobs: 'id, status',
})
