import { db } from '../db/db'
import { newId } from '../db/newId'
import { emit } from '../events/bus'
import { addDays, toDay } from './dates'
import { expand, firstOccurrence, fitRepeat, occurrenceKey } from './recurrence'
import type { CalendarItem, CanvasLink, DayString } from './types'

/** All calendar writes go through this file. Views read with the hooks in useCalendar.ts. */

export type ItemFields = Pick<
  CalendarItem,
  'title' | 'details' | 'date' | 'startTime' | 'endTime' | 'repeat' | 'until'
>

export function blankFields(date: DayString, startTime: string | null = null): ItemFields {
  return { title: '', details: '', date, startTime, endTime: null, repeat: null, until: null }
}

/** Returns a message for the user, or null if the fields can be saved. */
export function validate(fields: ItemFields): string | null {
  if (!fields.title.trim()) return 'Give it a title.'
  if (!fields.date) return 'Pick a date.'
  if (fields.startTime && fields.endTime && fields.endTime <= fields.startTime) {
    return 'The end time must be after the start time.'
  }
  const { repeat } = fields
  if (repeat && !(Number.isInteger(repeat.every) && repeat.every >= 1 && repeat.every <= 99)) {
    return 'Repeat every 1 to 99.'
  }
  if (repeat?.unit === 'week' && repeat.weekdays.length === 0) return 'Pick at least one weekday.'
  if (repeat && fields.until && fields.until < firstOccurrence(fields.date, repeat)) {
    return 'It stops repeating before it first happens. Pick a later end date.'
  }
  return null
}

/** Copies only the editable fields, so callers may pass a whole item without overwriting the rest. */
function normalize(fields: ItemFields): ItemFields {
  return {
    title: fields.title.trim(),
    details: fields.details,
    date: firstOccurrence(fields.date, fields.repeat),
    startTime: fields.startTime,
    repeat: fitRepeat(fields.repeat, fields.date),
    endTime: fields.startTime ? fields.endTime : null,
    until: fields.repeat ? fields.until : null,
  }
}

export async function createItem(fields: ItemFields): Promise<string> {
  const id = newId()
  await db.items.add({ ...normalize(fields), id, skipped: [], source: 'local', trashedAt: null, createdAt: Date.now() })
  return id
}

export async function updateItem(id: string, fields: ItemFields): Promise<void> {
  await db.transaction('rw', db.items, db.completions, async () => {
    const before = await db.items.get(id)
    if (!before) throw new Error('This event no longer exists.')
    const after = { ...before, ...normalize(fields) }
    await db.items.put(after)

    // Two repeating versions share keys. If either side is a one-off, carry its tick across.
    if (before.repeat && after.repeat) return
    const day = before.repeat ? after.date : before.date
    const done = await db.completions.get(occurrenceKey(before, day))
    if (!done) return
    await db.completions.delete(done.key)
    const newDay = after.repeat ? day : after.date
    await db.completions.put({ ...done, key: occurrenceKey(after, newDay), date: newDay })
  })
}

/**
 * `one` and `future` trim a repeating item for good; `day` is the occurrence that was opened.
 * `all` moves the whole item to the Trash, ticks included, so it can be put back intact.
 */
export async function deleteItem(id: string, scope: 'one' | 'future' | 'all', day: DayString): Promise<void> {
  await db.transaction('rw', db.items, db.completions, async () => {
    const item = await db.items.get(id)
    if (!item) return

    if (scope === 'one' && item.repeat) {
      await db.items.update(id, { skipped: [...item.skipped, day] })
      await db.completions.delete(occurrenceKey(item, day))
    } else if (scope === 'future' && item.repeat && day > item.date) {
      await db.items.update(id, { until: addDays(day, -1) })
      await db.completions
        .where('itemId')
        .equals(id)
        .filter((c) => c.date >= day)
        .delete()
    } else {
      await trashItems([id])
    }
  })
}

export async function trashItems(ids: string[]): Promise<void> {
  const trashedAt = Date.now()
  await db.items.where('id').anyOf(ids).modify({ trashedAt })
}

export async function restoreItem(id: string): Promise<void> {
  await db.items.update(id, { trashedAt: null })
}

/** Deletes everything in the Trash for good. */
export async function emptyTrash(): Promise<void> {
  await db.transaction('rw', db.items, db.completions, async () => {
    const ids = (await db.items.filter((item) => item.trashedAt !== null).primaryKeys()) as string[]
    await db.completions.where('itemId').anyOf(ids).delete()
    await db.items.bulkDelete(ids)
  })
}

export type CanvasFields = Pick<CalendarItem, 'title' | 'details' | 'date'> & { canvas: CanvasLink }

/**
 * Creates and updates items brought in from Canvas, in one go. They are always one-off and all day. Updating keeps the
 * user's own state (ticks, the Trash) and only replaces what Canvas owns.
 */
export async function saveCanvasItems(create: CanvasFields[], update: { id: string; fields: CanvasFields }[]): Promise<void> {
  const now = Date.now()
  await db.transaction('rw', db.items, async () => {
    await db.items.bulkAdd(
      create.map((fields) => ({
        ...fields,
        id: newId(),
        startTime: null,
        endTime: null,
        repeat: null,
        until: null,
        skipped: [],
        source: 'canvas' as const,
        trashedAt: null,
        createdAt: now,
      })),
    )
    for (const { id, fields } of update) await db.items.update(id, fields)
  })
}

/** Tick or untick one occurrence. Announces `task:completed` only once the tick is safely stored. */
export async function setDone(item: CalendarItem, date: DayString, done: boolean): Promise<void> {
  const key = occurrenceKey(item, date)
  if (!done) {
    await db.completions.delete(key)
    return
  }
  const completedAt = Date.now()
  const isNew = await db.transaction('rw', db.completions, async () => {
    if (await db.completions.get(key)) return false
    await db.completions.add({ key, itemId: item.id, date, completedAt })
    return true
  })
  if (isNew) {
    emit('task:completed', {
      key,
      taskId: item.id,
      occurrenceDate: date,
      title: item.title,
      source: item.source,
      completedAt,
    })
    if (date === toDay(new Date()) && (await isDayCleared(date))) emit('day:cleared', { date })
  }
}

async function isDayCleared(date: DayString): Promise<boolean> {
  const active = await db.items.filter((item) => item.trashedAt === null).toArray()
  const ticks = await db.completions.bulkGet(expand(active, date, date).map((o) => o.key))
  return ticks.every((tick) => tick !== undefined)
}
