import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { db } from './db'

it('upgrades version 1 calendar items without losing their repeats', async () => {
  const old = new Dexie('paper-trail')
  old.version(1).stores({ items: 'id', completions: 'key, itemId, date, completedAt' })
  await old.table('items').bulkAdd([
    { id: 'weekly', title: 'Class', date: '2026-12-15', weekdays: [2, 4] },
    { id: 'once', title: 'Dentist', date: '2026-12-16', weekdays: [] },
  ])
  old.close()

  expect(await db.items.get('weekly')).toEqual({
    id: 'weekly',
    title: 'Class',
    date: '2026-12-15',
    repeat: { unit: 'week', every: 1, weekdays: [2, 4] },
    trashedAt: null,
  })
  expect(await db.items.get('once')).toMatchObject({ repeat: null, trashedAt: null })
})
