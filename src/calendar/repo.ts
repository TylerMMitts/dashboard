import { db } from '../db/db'
import { newId } from '../db/newId'
import { emit } from '../events/bus'
import { addDays } from './dates'
import { firstOccurrence, occurrenceKey, repeats } from './recurrence'
import type { CalendarItem, DayString } from './types'

/** All calendar writes go through this file. Views read with the hooks in useCalendar.ts. */

export type ItemFields = Pick<
  CalendarItem,
  'title' | 'details' | 'date' | 'startTime' | 'endTime' | 'weekdays' | 'until'
>

export function blankFields(date: DayString, startTime: string | null = null): ItemFields {
  return { title: '', details: '', date, startTime, endTime: null, weekdays: [], until: null }
}

/** Returns a message for the user, or null if the fields can be saved. */
export function validate(fields: ItemFields): string | null {
  if (!fields.title.trim()) return 'Give it a title.'
  if (!fields.date) return 'Pick a date.'
  if (fields.startTime && fields.endTime && fields.endTime <= fields.startTime) {
    return 'The end time must be after the start time.'
  }
  if (repeats(fields) && fields.until && fields.until < firstOccurrence(fields.date, fields.weekdays)) {
    return 'It stops repeating before it first happens. Pick a later end date.'
  }
  return null
}

/** Copies only the editable fields, so callers may pass a whole item without overwriting the rest. */
function normalize(fields: ItemFields): ItemFields {
  return {
    title: fields.title.trim(),
    details: fields.details,
    date: firstOccurrence(fields.date, fields.weekdays),
    startTime: fields.startTime,
    weekdays: fields.weekdays,
    endTime: fields.startTime ? fields.endTime : null,
    until: repeats(fields) ? fields.until : null,
  }
}

export async function createItem(fields: ItemFields): Promise<string> {
  const id = newId()
  await db.items.add({ ...normalize(fields), id, skipped: [], source: 'local', createdAt: Date.now() })
  return id
}

export async function updateItem(id: string, fields: ItemFields): Promise<void> {
  await db.transaction('rw', db.items, db.completions, async () => {
    const before = await db.items.get(id)
    if (!before) throw new Error('This event no longer exists.')
    const after = { ...before, ...normalize(fields) }
    await db.items.put(after)

    // Two repeating versions share keys. If either side is a one-off, carry its tick across.
    if (repeats(before) && repeats(after)) return
    const day = repeats(before) ? after.date : before.date
    const done = await db.completions.get(occurrenceKey(before, day))
    if (!done) return
    await db.completions.delete(done.key)
    const newDay = repeats(after) ? day : after.date
    await db.completions.put({ ...done, key: occurrenceKey(after, newDay), date: newDay })
  })
}

/** `one` and `future` only make sense for repeating items; `day` is the occurrence that was opened. */
export async function deleteItem(id: string, scope: 'one' | 'future' | 'all', day: DayString): Promise<void> {
  await db.transaction('rw', db.items, db.completions, async () => {
    const item = await db.items.get(id)
    if (!item) return
    const completions = db.completions.where('itemId').equals(id)

    if (scope === 'one' && repeats(item)) {
      await db.items.update(id, { skipped: [...item.skipped, day] })
      await db.completions.delete(occurrenceKey(item, day))
    } else if (scope === 'future' && repeats(item) && day > item.date) {
      await db.items.update(id, { until: addDays(day, -1) })
      await completions.filter((c) => c.date >= day).delete()
    } else {
      await db.items.delete(id)
      await completions.delete()
    }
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
  }
}
