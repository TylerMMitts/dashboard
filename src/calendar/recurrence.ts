import { addDays, weekdayOf } from './dates'
import type { CalendarItem, DayString, Occurrence } from './types'

export const repeats = (item: Pick<CalendarItem, 'weekdays'>) => item.weekdays.length > 0

/**
 * Stable identity of one completion. A one-off keeps its key when moved to another day, so moving
 * a finished task neither unticks it nor lets it be rewarded twice.
 */
export function occurrenceKey(item: Pick<CalendarItem, 'id' | 'weekdays'>, date: DayString): string {
  return `${item.id}|${repeats(item) ? date : 'once'}`
}

export function occursOn(item: CalendarItem, day: DayString): boolean {
  if (!repeats(item)) return item.date === day
  return (
    day >= item.date &&
    (item.until === null || day <= item.until) &&
    item.weekdays.includes(weekdayOf(day)) &&
    !item.skipped.includes(day)
  )
}

/** Every occurrence from `from` to `to` (both inclusive): by day, then all-day first, then by time. */
export function expand(items: CalendarItem[], from: DayString, to: DayString): Occurrence[] {
  const result: Occurrence[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) {
    for (const item of items) {
      if (occursOn(item, day)) result.push({ key: occurrenceKey(item, day), item, date: day })
    }
  }
  return result.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.item.startTime ?? '').localeCompare(b.item.startTime ?? '') ||
      a.item.createdAt - b.item.createdAt,
  )
}

/** First matching weekday on or after the start, so a series never claims to start on a day it skips. */
export function firstOccurrence(date: DayString, weekdays: number[]): DayString {
  if (weekdays.length === 0) return date
  let day = date
  while (!weekdays.includes(weekdayOf(day))) day = addDays(day, 1)
  return day
}
