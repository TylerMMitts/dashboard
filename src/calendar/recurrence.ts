import { addDays, daysBetween, daysInMonth, formatDay, parseDay, weekdayOf } from './dates'
import type { CalendarItem, DayString, MonthlyRule, Occurrence, Repeat } from './types'

/**
 * Stable identity of one completion. A one-off keeps its key when moved to another day, so moving
 * a finished task neither unticks it nor lets it be rewarded twice.
 */
export function occurrenceKey(item: Pick<CalendarItem, 'id' | 'repeat'>, date: DayString): string {
  return `${item.id}|${item.repeat ? date : 'once'}`
}

const monthIndex = (day: DayString) => parseDay(day).getFullYear() * 12 + parseDay(day).getMonth()
const dayOfMonth = (day: DayString) => parseDay(day).getDate()
const nthOfMonth = (day: DayString) => Math.ceil(dayOfMonth(day) / 7)
const isLastWeek = (day: DayString) => dayOfMonth(day) + 7 > daysInMonth(day)
const weekStart = (day: DayString) => addDays(day, -weekdayOf(day))

/** Does the pattern that starts on `start` land on `day`? Ignores end dates and skipped days. */
function matches(repeat: Repeat, start: DayString, day: DayString): boolean {
  // The same date number, or the month's last day when the month is too short for it.
  const sameDate = () => dayOfMonth(day) === Math.min(dayOfMonth(start), daysInMonth(day))
  const months = monthIndex(day) - monthIndex(start)

  switch (repeat.unit) {
    case 'day':
      return daysBetween(start, day) % repeat.every === 0
    case 'week':
      return (
        repeat.weekdays.includes(weekdayOf(day)) &&
        (daysBetween(weekStart(start), weekStart(day)) / 7) % repeat.every === 0
      )
    case 'month':
      if (months % repeat.every !== 0) return false
      if (repeat.by === 'date') return sameDate()
      if (weekdayOf(day) !== weekdayOf(start)) return false
      return repeat.by === 'lastWeekday' ? isLastWeek(day) : nthOfMonth(day) === nthOfMonth(start)
    case 'year':
      return months % (12 * repeat.every) === 0 && sameDate()
  }
}

export function occursOn(item: CalendarItem, day: DayString): boolean {
  if (!item.repeat) return item.date === day
  return (
    day >= item.date &&
    (item.until === null || day <= item.until) &&
    matches(item.repeat, item.date, day) &&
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

/**
 * First day on or after `date` that fits. Only weekly patterns can start off-pattern (a Tuesday/Thursday
 * class entered on a Monday); every other pattern is defined by its own start date.
 */
export function firstOccurrence(date: DayString, repeat: Repeat | null): DayString {
  if (repeat?.unit !== 'week' || repeat.weekdays.length === 0) return date
  let day = date
  while (!repeat.weekdays.includes(weekdayOf(day))) day = addDays(day, 1)
  return day
}

const NTH = ['first', 'second', 'third', 'fourth']

/** The monthly patterns that make sense for a start date, worded for the editor. */
export function monthlyChoices(date: DayString): { by: MonthlyRule; label: string }[] {
  const weekday = formatDay(date, { weekday: 'long' })
  const choices: { by: MonthlyRule; label: string }[] = [{ by: 'date', label: `On day ${dayOfMonth(date)}` }]
  const nth = NTH[nthOfMonth(date) - 1]
  // A fifth Monday doesn't exist every month, so those dates offer only "last".
  if (nth) choices.push({ by: 'weekday', label: `On the ${nth} ${weekday}` })
  if (isLastWeek(date)) choices.push({ by: 'lastWeekday', label: `On the last ${weekday}` })
  return choices
}

/** Keep a monthly rule valid after the start date changes. */
export function fitRepeat(repeat: Repeat | null, date: DayString): Repeat | null {
  if (repeat?.unit !== 'month' || monthlyChoices(date).some((c) => c.by === repeat.by)) return repeat
  return { ...repeat, by: 'date' }
}

/** "Every 2 weeks on Tue, Thu until Jan 4, 2027" */
export function describeRepeat({ repeat, date, until }: Pick<CalendarItem, 'repeat' | 'date' | 'until'>): string {
  if (!repeat) return 'Once'
  let text = repeat.every === 1 ? `Every ${repeat.unit}` : `Every ${repeat.every} ${repeat.unit}s`
  if (repeat.unit === 'week') {
    // 2026-02-01 was a Sunday, so adding the weekday number gives a date with that weekday.
    const names = repeat.weekdays.map((d) => formatDay(addDays('2026-02-01', d), { weekday: 'short' }))
    text += ` on ${names.join(', ')}`
  } else if (repeat.unit === 'month') {
    const label = monthlyChoices(date).find((c) => c.by === repeat.by)?.label ?? ''
    text += ` ${label.replace(/^On/, 'on')}`
  } else if (repeat.unit === 'year') {
    text += ` on ${formatDay(date, { month: 'long', day: 'numeric' })}`
  }
  if (until) text += ` until ${formatDay(until, { month: 'short', day: 'numeric', year: 'numeric' })}`
  return text
}
