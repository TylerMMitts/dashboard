import type { DayString, TimeString } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export function toDay(date: Date): DayString {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function toTime(date: Date): TimeString {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Local midnight. (`new Date("2026-12-14")` would be UTC midnight: the wrong day in the Americas.) */
export function parseDay(day: DayString): Date {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

/** Goes through the calendar rather than adding 24 hours, so clock changes can't skip a day. */
export function addDays(day: DayString, count: number): DayString {
  const date = parseDay(day)
  date.setDate(date.getDate() + count)
  return toDay(date)
}

export function weekdayOf(day: DayString): number {
  return parseDay(day).getDay()
}

export function formatTime(time: TimeString): string {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** Whole days from `a` to `b`. Uses UTC so clock changes don't produce 23- or 25-hour days. */
export function daysBetween(a: DayString, b: DayString): number {
  return (Date.parse(b) - Date.parse(a)) / 86_400_000
}

export function daysInMonth(day: DayString): number {
  const date = parseDay(day)
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}

export function formatDay(day: DayString, options: Intl.DateTimeFormatOptions): string {
  return parseDay(day).toLocaleDateString(undefined, options)
}
