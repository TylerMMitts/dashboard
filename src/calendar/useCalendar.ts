import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { db } from '../db/db'
import { addDays, parseDay, toDay } from './dates'
import { expand, occurrenceKey } from './recurrence'
import type { CalendarItem, DayString, Occurrence } from './types'

export type OccurrenceWithState = Occurrence & { done: boolean }

/** Occurrences in a range (inclusive) with their ticks, kept live. Undefined while loading. */
export function useOccurrences(from: DayString, to: DayString): OccurrenceWithState[] | undefined {
  return useLiveQuery(async () => {
    const [items, completions] = await Promise.all([
      db.items.toArray(),
      db.completions.where('date').between(from, to, true, true).toArray(),
    ])
    const doneKeys = new Set(completions.map((c) => c.key))
    const active = items.filter((item) => item.trashedAt === null)
    return expand(active, from, to).map((o) => ({ ...o, done: doneKeys.has(o.key) }))
  }, [from, to])
}

function subscribeToClock(onChange: () => void) {
  const timer = setInterval(onChange, 30_000)
  document.addEventListener('visibilitychange', onChange)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', onChange)
  }
}

/** Today, rolling over at midnight even if the app is left open. */
export function useToday(): DayString {
  return useSyncExternalStore(subscribeToClock, () => toDay(new Date()))
}

/** Tasks ticked since local midnight today and over the last 7 days (today included). */
export function useDoneCounts(today: DayString): { today: number; week: number } | undefined {
  return useLiveQuery(async () => {
    const since = (day: DayString) => db.completions.where('completedAt').aboveOrEqual(parseDay(day).getTime()).count()
    const [todayCount, week] = await Promise.all([since(today), since(addDays(today, -6))])
    return { today: todayCount, week }
  }, [today])
}

/** Unticked one-offs from days before today, newest first. Missed days of repeating items don't count. */
export function useUnfinished(today: DayString): OccurrenceWithState[] | undefined {
  return useLiveQuery(async () => {
    const items = await db.items
      .filter((item) => item.trashedAt === null && item.repeat === null && item.date < today)
      .toArray()
    const keys = items.map((item) => occurrenceKey(item, item.date))
    const ticks = await db.completions.bulkGet(keys)
    return items
      .map((item, i) => ({ key: keys[i]!, item, date: item.date, done: ticks[i] !== undefined }))
      .filter((o) => !o.done)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [today])
}

/** Thrown-away items, most recent first. */
export function useTrash(): CalendarItem[] | undefined {
  return useLiveQuery(async () => {
    const items = await db.items.filter((item) => item.trashedAt !== null).toArray()
    return items.sort((a, b) => b.trashedAt! - a.trashedAt!)
  })
}
