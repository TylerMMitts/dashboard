import Dexie, { type EntityTable } from 'dexie'
import type { CalendarItem, Completion } from '../calendar/types'

/**
 * The single IndexedDB database. To change the schema, add a new `version(n)` block; never edit one
 * that has shipped, or existing data won't migrate. Only indexed fields are listed.
 */
export const db = new Dexie('paper-trail') as Dexie & {
  items: EntityTable<CalendarItem, 'id'>
  completions: EntityTable<Completion, 'key'>
}

db.version(1).stores({
  items: 'id',
  completions: 'key, itemId, date, completedAt',
})
