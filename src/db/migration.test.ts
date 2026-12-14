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

it('upgrades a version 3 game to kept planes', async () => {
  await db.delete()
  const old = new Dexie('paper-trail')
  old.version(3).stores({
    items: 'id', completions: 'key, itemId, date, completedAt', notes: 'id, folderId', folders: 'id',
    settings: 'key', ink: 'noteId', game: 'id', rewards: 'key',
  })
  await old.table('game').add({
    id: 'save', worldNotes: [], stockpile: 2, coins: 10, reputation: 1, planes: 4,
    deliveries: [{ id: 'd', destination: 'park', returnsAt: 1 }], upgrades: ['open-sign'],
    totals: { deposited: 5, recycled: 1, folded: 4, delivered: 0 },
  })
  old.close()

  await db.open()
  const save = await db.game.get('save')
  expect(save).toMatchObject({ stockpile: 4, coins: 14, planes: [], flights: [], story: { act: 1 } })
  expect(save).not.toHaveProperty('deliveries')
})
