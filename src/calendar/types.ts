/** A calendar day as "YYYY-MM-DD" in local time. Sorts and compares correctly as plain text. */
export type DayString = string
/** A 24-hour local time, "HH:MM". */
export type TimeString = string

/**
 * How an item repeats, counted from its `date`. `every` is the interval: 2 with unit "week" is biweekly.
 * Months that are too short use their last day, so "the 31st" falls on Feb 28.
 */
export type Repeat =
  | { unit: 'day'; every: number }
  /** `weekdays`: 0 = Sunday … 6 = Saturday, never empty. Weeks start on Sunday. */
  | { unit: 'week'; every: number; weekdays: number[] }
  /** `by`: same day of the month, same nth weekday ("second Monday"), or last such weekday. */
  | { unit: 'month'; every: number; by: MonthlyRule }
  | { unit: 'year'; every: number }

export type MonthlyRule = 'date' | 'weekday' | 'lastWeekday'

/** One event or task. Repeating items are stored once and expanded into occurrences when shown. */
export interface CalendarItem {
  id: string
  title: string
  details: string
  /** The day it happens or, if it repeats, the first day it happens. */
  date: DayString
  /** Null means all day. */
  startTime: TimeString | null
  /** Null with a start time means "no set end"; views draw it as one hour. */
  endTime: TimeString | null
  /** Null means it happens once. */
  repeat: Repeat | null
  /** Last day it may repeat on, inclusive. Null means forever. */
  until: DayString | null
  /** Days removed from a repeating item ("delete only this day"). */
  skipped: DayString[]
  source: 'local' | 'canvas'
  /** When it was thrown away (epoch ms), or null. Trashed items appear only in the Trash. */
  trashedAt: number | null
  createdAt: number
}

/** Exists only while the occurrence is ticked; unticking deletes it. */
export interface Completion {
  /** See occurrenceKey(). */
  key: string
  itemId: string
  date: DayString
  completedAt: number
}

export interface Occurrence {
  key: string
  item: CalendarItem
  date: DayString
}
