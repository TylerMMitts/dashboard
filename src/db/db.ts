import Dexie, { type EntityTable } from 'dexie'
import type { CalendarItem, Completion } from '../calendar/types'
import type { GameSave, Reward } from '../game/logic/types'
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
