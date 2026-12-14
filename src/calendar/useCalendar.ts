import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { db } from '../db/db'
import { addDays, parseDay, toDay } from './dates'
import { expand } from './recurrence'
import type { DayString, Occurrence } from './types'

export type OccurrenceWithState = Occurrence & { done: boolean }

/** Occurrences in a range (inclusive) with their ticks, kept live. Undefined while loading. */
export function useOccurrences(from: DayString, to: DayString): OccurrenceWithState[] | undefined {
  return useLiveQuery(async () => {
    const [items, completions] = await Promise.all([
      db.items.toArray(),
      db.completions.where('date').between(from, to, true, true).toArray(),
    ])
    const doneKeys = new Set(completions.map((c) => c.key))
    return expand(items, from, to).map((o) => ({ ...o, done: doneKeys.has(o.key) }))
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
