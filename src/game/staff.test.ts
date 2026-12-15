import { describe, expect, it } from 'vitest'
import { DESTINATIONS } from './logic/catalog'
import { foldPlane } from './logic/planes'
import { deposit, dropNote, newGame } from './logic/rules'
import {
  changeStaffSettings,
  coatColors,
  customizeEmployee,
  hire,
  JOB_IDS,
  JOBS,
  mix,
  paintingNow,
  setOnDuty,
  staffState,
  STROKES,
  work,
  type JobId,
} from './logic/staff'
import type { GameSave } from './logic/types'
import { Walker } from './logic/walker'

const DAY = '2026-12-14'
const base = (over: Partial<GameSave> = {}): GameSave => ({
  ...newGame(),
  coins: 1000,
  stockpile: 50,
  upgrades: ['open-sign', 'plane-workshop', 'second-counter', 'paint-shop'],
  ...over,
})
const ids = (n: number) => Array.from({ length: n }, (_, i) => `n${i}`)
const withNotes = (save: GameSave, n: number) => ids(n).reduce((s, id) => dropNote(s, id, ''), save)
/** Keep working for a while on one day. */
function shift(save: GameSave, { seconds = 600, day = DAY, from = 0 } = {}) {
  for (let t = 0; t < seconds; t += 2) save = work(save, from + t * 1000, day)
  return save
}
/** Someone already hired, with the hiring price given back. */
const only = (job: JobId, over: Partial<GameSave> = {}) => ({ ...hire(base(), job), coins: 1000, ...over })

describe('hiring', () => {
  it('costs coins, needs the right building, and happens once', () => {
    const save = hire(base(), 'runner')
    expect(save.coins).toBe(1000 - JOBS.runner.coins)
    expect(hire(save, 'runner')).toBe(save)
    const early = base({ upgrades: ['open-sign'] })
    for (const job of JOB_IDS) expect(hire(early, job)).toBe(early)
    const poor = base({ coins: 5 })
    expect(hire(poor, 'pilot')).toBe(poor)
  })

  it('allows new names and colors, with valid choices only', () => {
    const save = hire(base(), 'runner')
    expect(customizeEmployee(save, 'runner', { name: ' Ziggy ' }).employees[0]!.name).toBe('Ziggy')
    expect(customizeEmployee(save, 'runner', { name: ' ' })).toBe(save)
    expect(customizeEmployee(save, 'runner', { color: 'red' })).toBe(save)
  })
})

describe('wages', () => {
  const { wage } = JOBS.runner

  it('are taken once a day, at the first piece of work', () => {
    const save = shift(withNotes(only('runner'), 6))
    expect(save).toMatchObject({ stockpile: 56, coins: 1000 - wage })
    const tomorrow = shift(dropNote(save, 'late', ''), { day: '2026-12-15', from: 1e8 })
    expect(tomorrow.coins).toBe(1000 - 2 * wage)
  })

  it('cost nothing for days away or days without work', () => {
    const idle = only('runner')
    expect(shift(idle)).toBe(idle)
    const weekLater = shift(dropNote(shift(withNotes(idle, 1)), 'x', ''), { day: '2026-12-21', from: 1e9 })
    expect(weekLater.coins).toBe(1000 - 2 * wage)
  })

  it('pause work when there are too few coins, without debt', () => {
    const broke = withNotes(only('runner', { coins: 2 }), 3)
    expect(shift(broke)).toBe(broke)
    expect(staffState(broke, broke.employees[0]!, DAY).mood).toBe('unpaid')
    expect(shift({ ...broke, coins: wage })).toMatchObject({ coins: 0, stockpile: 53 })
  })

  it('are not charged on a day off', () => {
    const off = withNotes(setOnDuty(only('runner'), 'runner', false), 3)
    expect(shift(off)).toBe(off)
  })
})

describe('the runner', () => {
  it('leaves notes that are already being fetched, and takes one at a time', () => {
    const taken = new Set(['n0'])
    const first = work(withNotes(only('runner'), 2), 0, DAY, taken)
    expect(first.employees[0]!.claim).toBe('n1')
    expect(first.worldNotes).toHaveLength(2) // not in the shop yet
    expect(work(first, 4000, DAY, taken)).toBe(first)
    expect(work(first, 12_000, DAY, taken).worldNotes.map((n) => n.id)).toEqual(['n0'])
  })

  it('copes when someone else brings in the note', () => {
    const claimed = work(withNotes(only('runner'), 1), 0, DAY)
    const after = shift(deposit(claimed, ['n0']), { from: 12_000 })
    expect(after).toMatchObject({ stockpile: 51, worldNotes: [], employees: [{ claim: null }] })
  })
})

it('walkers still arrive when the world changes on their last step', () => {
  const walker = new Walker({ x: 12, y: 8 })
  let arrived = false
  walker.setWorld(() => true)
  walker.walkTo({ x: 14, y: 8 }, () => (arrived = true))
  for (let i = 0; i < 100; i++) {
    walker.tick(0.02)
    walker.setWorld(() => true)
  }
  expect(arrived).toBe(true)
  expect(walker.position).toEqual({ x: 14, y: 8 })
})

describe('the folder', () => {
  it('recycles the chosen share of new notes and leaves the rest', () => {
    const save = only('folder', { stockpile: 10 })
    expect(shift(save)).toBe(save) // old notes are left alone
    const after = shift(deposit(withNotes(save, 9), ids(9)))
    expect(after.totals.recycled).toBe(4)
    expect(after).toMatchObject({ stockpile: 15, coins: 1000 - JOBS.folder.wage + 20 })
  })

  it('never touches the notes being kept', () => {
    const save = changeStaffSettings(only('folder', { stockpile: 0 }), { share: 1, keepNotes: 5 })
    expect(shift(deposit(withNotes(save, 8), ids(8))).stockpile).toBe(5)
  })
})

describe('the plane maker', () => {
  it('folds until every space is full, keeping some notes back', () => {
    const save = shift(only('maker'))
    expect(new Set(save.planes.map((p) => p.id)).size).toBe(2)
    expect(save.stockpile).toBe(44)
    expect(shift(only('maker', { stockpile: 7 })).planes).toHaveLength(0)
  })
})

describe('the pilot', () => {
  /** Two planes with capacity, lift and range at this level. */
  const fleet = (save: GameSave, level = 0) => {
    const { planes } = foldPlane(foldPlane(base(), 'a'), 'b')
    return { ...save, planes: planes.map((p) => ({ ...p, parts: { ...p.parts, capacity: level, lift: level, range: level } })) }
  }

  it('picks the best paying trip, collects, and spends a note on every parcel', () => {
    const start = fleet(only('pilot'))
    expect(work(start, 0, DAY).flights[0]).toMatchObject({ target: 'library', parcels: 1 })
    const end = shift(start, { seconds: 4 * 3600 })
    expect(end).toMatchObject({ stockpile: 5, flights: [], coins: 1000 - JOBS.pilot.wage + 45 * 10 })
    expect(end.totals.delivered).toBe(45)
  })

  it('flies where it is told', () => {
    const save = changeStaffSettings(fleet(only('pilot')), { destination: 'park' })
    expect(work(save, 0, DAY).flights[0]!.target).toBe('park')
  })

  it('holds back for a big order it can fill, unless told to skip orders', () => {
    const waiting = { ...fleet(only('pilot', { stockpile: 8 }), 5), orders: [{ id: 'bakery', delivered: 0 }] } // 3 spare notes, 5 needed
    expect(work(waiting, 0, DAY)).toBe(waiting)
    expect(staffState(waiting, waiting.employees[0]!, DAY).text).toContain('Old Mill Bakery')
    expect(work({ ...waiting, stockpile: 10 }, 0, DAY).flights[0]!.target).toBe('bakery')
    expect(work(changeStaffSettings(waiting, { orders: false }), 0, DAY).flights[0]!.target).toBe(DESTINATIONS.at(-1)!.id)
  })

  it('leaves reserved planes alone', () => {
    const save = fleet(only('pilot'))
    const reserved = { ...save, planes: save.planes.map((p) => ({ ...p, reserved: true })) }
    expect(work(reserved, 0, DAY)).toBe(reserved)
  })
})

describe('the painter', () => {
  it('paints one building at a time and stops when everything matches', () => {
    const some = shift(only('painter'), { seconds: 120 })
    expect(some.coats['plane-workshop']!.strokes).toBe(4)
    expect(coatColors(some, 'plane-workshop').roof).toBe(mix('#b9cbd6', '#4f7393', 4 / STROKES))
    const done = shift(some, { seconds: 3000, from: 130_000 })
    expect(paintingNow(done)).toBeNull()
    expect(coatColors(done, 'paint-shop')).toEqual({ walls: '#c6dbe8', roof: '#c65b78' })
    expect(Object.keys(done.coats)).toHaveLength(3) // only buildings that exist
    expect(paintingNow(changeStaffSettings(done, { theme: 'match' }))).toBe('plane-workshop')
  })
})

it('a full staff never makes notes or loses any', () => {
  const hired = JOB_IDS.reduce(hire, base({ coins: 5000, stockpile: 0 }))
  const save = shift(withNotes(hired, 40), { seconds: 7200 })
  const flying = save.flights.reduce((n, f) => n + f.parcels, 0)
  expect(save.totals.deposited).toBe(40)
  expect(save.stockpile + save.totals.recycled + save.totals.folded * 3 + save.totals.delivered + flying).toBe(40)
})
