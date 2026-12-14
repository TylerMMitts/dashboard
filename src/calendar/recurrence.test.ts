import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import { expand, firstOccurrence } from './recurrence'
import type { CalendarItem } from './types'

const item = (over: Partial<CalendarItem> = {}): CalendarItem => ({
  id: 'a',
  title: 'Class',
  details: '',
  date: '2026-12-14', // a Monday
  startTime: null,
  endTime: null,
  weekdays: [],
  until: null,
  skipped: [],
  source: 'local',
  createdAt: 0,
  ...over,
})
const days = (i: CalendarItem, from: string, to: string) => expand([i], from, to).map((o) => o.date)

describe('expand', () => {
  it('shows a one-off only on its day', () => {
    expect(days(item(), '2026-12-01', '2026-12-31')).toEqual(['2026-12-14'])
    expect(days(item(), '2026-12-15', '2026-12-31')).toEqual([])
  })

  it('repeats every Tuesday and Thursday, never before the start', () => {
    const tueThu = item({ date: '2026-12-15', weekdays: [2, 4] })
    expect(days(tueThu, '2026-12-01', '2026-12-25')).toEqual([
      '2026-12-15',
      '2026-12-17',
      '2026-12-22',
      '2026-12-24',
    ])
  })

  it('honors the inclusive end date and skipped days', () => {
    const mondays = item({ weekdays: [1], until: '2027-01-04', skipped: ['2026-12-21'] })
    expect(days(mondays, '2026-12-01', '2027-02-01')).toEqual(['2026-12-14', '2026-12-28', '2027-01-04'])
  })

  it('sorts all-day before timed, then by time', () => {
    const list = [
      item({ id: 'late', startTime: '15:00' }),
      item({ id: 'early', startTime: '09:00' }),
      item({ id: 'allday' }),
    ]
    expect(expand(list, '2026-12-14', '2026-12-14').map((o) => o.item.id)).toEqual(['allday', 'early', 'late'])
  })
})

it('moves a series start to its first matching weekday', () => {
  expect(firstOccurrence('2026-12-14', [2, 4])).toBe('2026-12-15')
  expect(firstOccurrence('2026-12-14', [1])).toBe('2026-12-14')
  expect(firstOccurrence('2026-12-14', [])).toBe('2026-12-14')
})

it('steps one day at a time across clock changes and year ends', () => {
  expect(addDays('2026-03-07', 1)).toBe('2026-03-08')
  expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
  expect(addDays('2026-11-01', 1)).toBe('2026-11-02')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})
