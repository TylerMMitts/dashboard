/** A calendar day as "YYYY-MM-DD" in local time. Sorts and compares correctly as plain text. */
export type DayString = string
/** A 24-hour local time, "HH:MM". */
export type TimeString = string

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
  /** Weekdays it repeats on, 0 = Sunday … 6 = Saturday. Empty means it happens once. */
  weekdays: number[]
  /** Last day it may repeat on, inclusive. Null means forever. */
  until: DayString | null
  /** Days removed from a repeating item ("delete only this day"). */
  skipped: DayString[]
  source: 'local' | 'canvas'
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
