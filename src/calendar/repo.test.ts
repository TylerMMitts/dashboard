import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { db } from '../db/db'
import { on } from '../events/bus'
import { expand } from './recurrence'
import { blankFields, createItem, deleteItem, emptyTrash, restoreItem, setDone, updateItem, validate } from './repo'

const completed = vi.fn()
let off: () => void

beforeEach(async () => {
  await Promise.all([db.items.clear(), db.completions.clear()])
  completed.mockClear()
  off = on('task:completed', completed)
})
afterEach(() => off())

const fields = (over = {}) => ({ ...blankFields('2026-12-14'), title: 'Gym', ...over })
const weekly = (...weekdays: number[]) => ({ unit: 'week' as const, every: 1, weekdays })
const load = async (id: string) => (await db.items.get(id))!
const keys = async () => (await db.completions.toArray()).map((c) => c.key).sort()

it('announces a tick once, and nothing on untick', async () => {
  const id = await createItem(fields())
  const item = await load(id)
  await setDone(item, item.date, true)
  await setDone(item, item.date, true)
  expect(completed).toHaveBeenCalledOnce()
  expect(completed.mock.calls[0]![0]).toMatchObject({ key: `${id}|once`, taskId: id, title: 'Gym' })
  await setDone(item, item.date, false)
  expect(completed).toHaveBeenCalledOnce()
  expect(await keys()).toEqual([])
})

it('gives each day of a repeating task its own key', async () => {
  const id = await createItem(fields({ repeat: weekly(1) }))
  const item = await load(id)
  await setDone(item, '2026-12-14', true)
  await setDone(item, '2026-12-21', true)
  expect(await keys()).toEqual([`${id}|2026-12-14`, `${id}|2026-12-21`])
})

it('keeps a finished one-off finished, under the same key, when it moves', async () => {
  const id = await createItem(fields())
  await setDone(await load(id), '2026-12-14', true)
  await updateItem(id, fields({ date: '2026-12-18' }))
  expect(await db.completions.toArray()).toMatchObject([{ key: `${id}|once`, date: '2026-12-18' }])
})

it('carries the tick when a one-off starts repeating, and back', async () => {
  const id = await createItem(fields())
  await setDone(await load(id), '2026-12-14', true)
  await updateItem(id, fields({ repeat: weekly(1) }))
  expect(await keys()).toEqual([`${id}|2026-12-14`])
  await updateItem(id, fields())
  expect(await keys()).toEqual([`${id}|once`])
})

it('deletes one day, later days, or everything', async () => {
  const id = await createItem(fields({ repeat: weekly(1) }))
  const dates = async () => expand(await db.items.toArray(), '2026-12-01', '2027-01-12').map((o) => o.date)
  await setDone(await load(id), '2026-12-14', true)
  await setDone(await load(id), '2027-01-04', true)

  await deleteItem(id, 'one', '2026-12-21')
  expect(await dates()).toEqual(['2026-12-14', '2026-12-28', '2027-01-04', '2027-01-11'])
  await deleteItem(id, 'future', '2027-01-04')
  expect(await dates()).toEqual(['2026-12-14', '2026-12-28'])
  expect(await keys()).toEqual([`${id}|2026-12-14`])

  // The whole item goes to the Trash with its ticks, and comes back intact.
  await deleteItem(id, 'all', '2026-12-14')
  expect((await load(id)).trashedAt).not.toBeNull()
  await restoreItem(id)
  expect((await load(id)).trashedAt).toBeNull()
  expect(await keys()).toEqual([`${id}|2026-12-14`])

  await deleteItem(id, 'all', '2026-12-14')
  await emptyTrash()
  expect(await db.items.count()).toBe(0)
  expect(await keys()).toEqual([])
})

it('rejects fields that cannot be scheduled', () => {
  expect(validate(fields())).toBeNull()
  expect(validate(fields({ title: '  ' }))).toMatch(/title/)
  expect(validate(fields({ startTime: '10:00', endTime: '09:00' }))).toMatch(/end time/)
  expect(validate(fields({ repeat: weekly(2), until: '2026-12-14' }))).toMatch(/stops repeating/)
  expect(validate(fields({ repeat: weekly() }))).toMatch(/weekday/)
  expect(validate(fields({ repeat: { unit: 'day', every: 0 } }))).toMatch(/1 to 99/)
})
