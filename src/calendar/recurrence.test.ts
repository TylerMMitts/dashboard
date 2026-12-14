import { describe, expect, it } from 'vitest'
import { addDays } from './dates'
import { describeRepeat, expand, firstOccurrence, fitRepeat, monthlyChoices } from './recurrence'
import type { CalendarItem, Repeat } from './types'

const item = (over: Partial<CalendarItem> = {}): CalendarItem => ({
  id: 'a',
  title: 'Class',
  details: '',
  date: '2026-12-14', // a Monday
  startTime: null,
  endTime: null,
  repeat: null,
  until: null,
  skipped: [],
  source: 'local',
  trashedAt: null,
  createdAt: 0,
  ...over,
})
const weekly = (...weekdays: number[]): Repeat => ({ unit: 'week', every: 1, weekdays })
const days = (i: CalendarItem, from: string, to: string) => expand([i], from, to).map((o) => o.date)

describe('expand', () => {
  it('shows a one-off only on its day', () => {
    expect(days(item(), '2026-12-01', '2026-12-31')).toEqual(['2026-12-14'])
    expect(days(item(), '2026-12-15', '2026-12-31')).toEqual([])
  })

  it('repeats every Tuesday and Thursday, never before the start', () => {
    const tueThu = item({ date: '2026-12-15', repeat: weekly(2, 4) })
    expect(days(tueThu, '2026-12-01', '2026-12-25')).toEqual([
      '2026-12-15',
      '2026-12-17',
      '2026-12-22',
      '2026-12-24',
    ])
  })

  it('honors the inclusive end date and skipped days', () => {
    const mondays = item({ repeat: weekly(1), until: '2027-01-04', skipped: ['2026-12-21'] })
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
  expect(firstOccurrence('2026-12-14', weekly(2, 4))).toBe('2026-12-15')
  expect(firstOccurrence('2026-12-14', weekly(1))).toBe('2026-12-14')
  expect(firstOccurrence('2026-12-14', null)).toBe('2026-12-14')
})

it('steps one day at a time across clock changes and year ends', () => {
  expect(addDays('2026-03-07', 1)).toBe('2026-03-08')
  expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
  expect(addDays('2026-11-01', 1)).toBe('2026-11-02')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})

describe('repeat patterns', () => {
  it('every 2 weeks, on two weekdays, across the new year', () => {
    const biweekly = item({ date: '2026-12-17', repeat: { unit: 'week', every: 2, weekdays: [1, 4] } })
    // Starts Thursday; the Monday of that same week is already past.
    expect(days(biweekly, '2026-12-01', '2027-01-20')).toEqual([
      '2026-12-17',
      '2026-12-28',
      '2026-12-31',
      '2027-01-11',
      '2027-01-14',
    ])
  })

  it('stays on schedule across a clock change', () => {
    const biweekly = item({ date: '2026-03-01', repeat: { unit: 'week', every: 2, weekdays: [0] } })
    expect(days(biweekly, '2026-03-01', '2026-04-01')).toEqual(['2026-03-01', '2026-03-15', '2026-03-29'])
    const thirdDay = item({ date: '2026-03-06', repeat: { unit: 'day', every: 3 } })
    expect(days(thirdDay, '2026-03-06', '2026-03-16')).toEqual([
      '2026-03-06',
      '2026-03-09',
      '2026-03-12',
      '2026-03-15',
    ])
  })

  it('monthly on the 31st uses the last day of shorter months', () => {
    const monthly = item({ date: '2026-12-31', repeat: { unit: 'month', every: 1, by: 'date' } })
    expect(days(monthly, '2026-12-01', '2027-04-30')).toEqual([
      '2026-12-31',
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
      '2027-04-30',
    ])
  })

  it('monthly on the second Monday, and on the last Monday every other month', () => {
    const second = item({ repeat: { unit: 'month', every: 1, by: 'weekday' } })
    expect(days(second, '2026-12-01', '2027-02-28')).toEqual(['2026-12-14', '2027-01-11', '2027-02-08'])
    const last = item({ date: '2026-12-28', repeat: { unit: 'month', every: 2, by: 'lastWeekday' } })
    expect(days(last, '2026-12-01', '2027-04-30')).toEqual(['2026-12-28', '2027-02-22', '2027-04-26'])
  })

  it('yearly on Feb 29 uses Feb 28 outside leap years', () => {
    const leap = item({ date: '2028-02-29', repeat: { unit: 'year', every: 1 } })
    expect(days(leap, '2028-01-01', '2029-12-31')).toEqual(['2028-02-29', '2029-02-28'])
  })

  it('offers only monthly rules that exist for the date', () => {
    expect(monthlyChoices('2026-12-14').map((c) => c.by)).toEqual(['date', 'weekday'])
    expect(monthlyChoices('2026-12-28').map((c) => c.by)).toEqual(['date', 'weekday', 'lastWeekday'])
    expect(monthlyChoices('2026-12-31').map((c) => c.by)).toEqual(['date', 'lastWeekday'])
    expect(fitRepeat({ unit: 'month', every: 1, by: 'lastWeekday' }, '2026-12-14')).toMatchObject({ by: 'date' })
  })

  it('describes itself', () => {
    const repeat: Repeat = { unit: 'week', every: 2, weekdays: [2, 4] }
    expect(describeRepeat({ repeat, date: '2026-12-15', until: null })).toBe('Every 2 weeks on Tue, Thu')
  })
})
