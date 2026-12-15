import { DESTINATIONS, isColor, MAX_NAME, PAPER, type UpgradeId } from './catalog'
import { capacity, deliveriesOpen, foldPlane, orderInfo, planTrip, sendOrder, sendTrip, spaces, tripPay } from './planes'
import { runStations, stationWork, withSpare, runLines } from './factory'
import { bestBoardJob, sendBoard } from './endless'
import { collect, deposit, recycle } from './rules'
import type { Coat, Employee, GameSave, StaffSettings } from './types'

/**
 * Employees. They work while the app is open and never catch up on time away. A wage is taken when
 * someone does their first job of the day, so days away and days without work cost nothing. If the
 * coins aren't there, they wait; debt never builds up. As in rules.ts, a refused move returns the same save.
 */

export type JobId = 'runner' | 'folder' | 'maker' | 'pilot' | 'painter'

export interface Job {
  name: string
  about: string
  /** Suggested name for whoever takes the job. */
  person: string
  color: string
  coins: number
  wage: number
  needs: UpgradeId
  /** Seconds each piece of work takes. */
  seconds: number
}

export const JOBS: Record<JobId, Job> = {
  runner: { name: 'Runner', about: 'Fetches sticky notes from the grass.', person: 'Pip', color: '#e9a15f', coins: 60, wage: 3, needs: 'plane-workshop', seconds: 12 },
  folder: { name: 'Folder', about: 'Recycles a share of the notes that come in.', person: 'Dot', color: '#5b9a9a', coins: 80, wage: 3, needs: 'plane-workshop', seconds: 8 },
  maker: { name: 'Plane maker', about: 'Folds planes until every space is full, then runs the part stations.', person: 'Fern', color: '#5f8a6b', coins: 110, wage: 4, needs: 'second-counter', seconds: 30 },
  pilot: { name: 'Pilot', about: 'Sends planes out and welcomes them home.', person: 'Skye', color: '#4f7393', coins: 160, wage: 6, needs: 'second-counter', seconds: 5 },
  painter: { name: 'Painter', about: 'Slowly paints the other buildings.', person: 'Moss', color: '#c65b78', coins: 100, wage: 3, needs: 'paint-shop', seconds: 30 },
}
export const JOB_IDS = Object.keys(JOBS) as JobId[]

export const KEEP_OPTIONS = [0, 5, 10, 20, 40]
export const KEEP_COIN_OPTIONS = [0, 50, 100, 250, 500, 1000]
export const SHARES = [
  [0.25, '1 in 4'],
  [0.5, 'Half'],
  [1, 'All of them'],
] as const

// ---------- Painting ----------

export type ThemeId = 'bright' | 'soft' | 'earthy' | 'match'
export const THEME_NAMES: Record<ThemeId, string> = {
  bright: 'Bright',
  soft: 'Soft',
  earthy: 'Earthy',
  match: 'Same as my shop',
}

export interface Colors {
  walls: string
  roof: string
}

/** Buildings the player can't paint in design mode, and their colors when new. */
export const PAINTABLE = {
  'plane-workshop': { walls: PAPER, roof: '#b9cbd6' },
  'second-counter': { walls: '#c99a6c', roof: '#7fa8b8' },
  'paint-shop': { walls: '#f7ecd9', roof: '#e6b5a6' },
  hangar: { walls: PAPER, roof: '#cfd9c9' },
  'hangar-2': { walls: PAPER, roof: '#cfd9c9' },
  'hangar-3': { walls: PAPER, roof: '#cfd9c9' },
} satisfies Partial<Record<UpgradeId, Colors>>
export type PaintableId = keyof typeof PAINTABLE
const PAINTABLE_IDS = Object.keys(PAINTABLE) as PaintableId[]

/** One pair per building, in the order of PAINTABLE. */
const THEMES: Record<Exclude<ThemeId, 'match'>, [walls: string, roof: string][]> = {
  bright: [['#f2d05c', '#4f7393'], ['#c65b78', '#f2d05c'], ['#c6dbe8', '#c65b78'], ['#e9a15f', '#5b9a9a'], ['#cfe0c3', '#c8674f'], ['#cdb9e0', '#f2d05c']],
  soft: [['#efc9c4', '#cdb9e0'], ['#cfe0c3', '#efc9c4'], ['#f3d9b1', '#c6dbe8'], ['#c6dbe8', '#cfe0c3'], ['#cdb9e0', '#f3d9b1'], ['#f3d9b1', '#efc9c4']],
  earthy: [['#f3d9b1', '#8a6040'], ['#8a6040', '#c8674f'], ['#c99a6c', '#5f8a6b'], ['#cfe0c3', '#5f8a6b'], ['#f3d9b1', '#c8674f'], ['#c99a6c', '#55504a']],
}

export const STROKES = 10

function target(save: GameSave, id: PaintableId): Colors {
  const { theme } = save.staff
  if (theme === 'match') return { walls: save.look.walls, roof: save.look.roof }
  const [walls, roof] = THEMES[theme][PAINTABLE_IDS.indexOf(id)]!
  return { walls, roof }
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** A color part of the way from one to another. */
export function mix(from: string, to: string, part: number): string {
  const [a, b] = [channels(from), channels(to)]
  return '#' + a.map((c, i) => Math.round(c + (b[i]! - c) * part).toString(16).padStart(2, '0')).join('')
}

/** What a building looks like now, perhaps half painted. */
export function coatColors(save: GameSave, id: PaintableId): Colors {
  const coat = save.coats[id]
  if (!coat) return PAINTABLE[id]
  const part = coat.strokes / STROKES
  return { walls: mix(coat.from.walls, coat.to.walls, part), roof: mix(coat.from.roof, coat.to.roof, part) }
}

const same = (a: Colors, b: Colors) => a.walls === b.walls && a.roof === b.roof

/** The building the painter is on, or null when everything matches the theme. */
export function paintingNow(save: GameSave): PaintableId | null {
  const unfinished = (id: PaintableId) => {
    const coat = save.coats[id]
    return !coat || !same(coat.to, target(save, id)) || coat.strokes < STROKES
  }
  return PAINTABLE_IDS.find((id) => save.upgrades.includes(id) && unfinished(id)) ?? null
}

function paintStroke(save: GameSave): GameSave {
  const id = paintingNow(save)
  if (!id) return save
  const to = target(save, id)
  const old = save.coats[id]
  const coat: Coat = old && same(old.to, to) ? { ...old, strokes: old.strokes + 1 } : { from: coatColors(save, id), to, strokes: 1 }
  return { ...save, coats: { ...save.coats, [id]: coat } }
}

// ---------- The other jobs ----------

/** Carries in the note picked up last time, then goes for the next one. */
function runNotes(save: GameSave, taken: ReadonlySet<string>): GameSave {
  const claim = save.employees.find((e) => e.job === 'runner')?.claim
  const after = claim ? deposit(save, [claim]) : save
  const next = after.worldNotes.find((n) => n.spot >= 0 && !taken.has(n.id))
  if (!claim && !next) return save
  return changeEmployee(after, 'runner', { claim: next?.id ?? null })
}

function recycleShare(save: GameSave): GameSave {
  const { share, sorted, keepNotes } = save.staff
  const due = Math.floor((save.totals.deposited - sorted) * share)
  const notes = Math.min(due, save.stockpile - keepNotes)
  if (notes <= 0) return save
  const after = recycle(save, notes)
  return { ...after, staff: { ...after.staff, sorted: sorted + notes / share } }
}

/** A big order the whole fleet could carry. Worth keeping planes and notes back for. */
const savingFor = (save: GameSave) =>
  save.staff.orders
    ? save.orders
        .map((o) => orderInfo(o.id))
        .find((info) => info.allAtOnce && save.planes.reduce((sum, p) => sum + capacity(p, info), 0) >= info.parcels)
    : undefined

/** The trip that pays most per note, or the one the player chose. */
function chooseTrip(save: GameSave): string | null {
  const { destination } = save.staff
  let best: { id: string; pay: number } | null = null
  for (const place of DESTINATIONS) {
    if (destination !== 'best' && destination !== place.id) continue
    const trip = planTrip(save, place)
    if ('problem' in trip) continue
    const pay = tripPay(trip.planes[0]!, place, trip.parcels).total / trip.parcels
    if (!best || pay > best.pay) best = { id: place.id, pay }
  }
  return best?.id ?? null
}

function fly(save: GameSave, now: number, today: string): GameSave {
  const landed = collect(save, now)
  if (landed !== save) return landed
  if (!deliveriesOpen(save)) return save
  return withSpare(save, (s) => {
    if (s.staff.orders) {
      for (const order of s.orders) {
        const sent = sendOrder(s, order.id, `pilot-${now}`, now)
        if (sent !== s) return sent
      }
      if (savingFor(s)) return s
    }
    if (s.staff.destination === 'best') {
      const slot = bestBoardJob(s, today)
      if (slot !== null) return sendBoard(s, slot, today, `pilot-${now}`, now)
    }
    const place = chooseTrip(s)
    return place ? sendTrip(s, place, `pilot-${now}`, now) : s
  })
}

function doJob(save: GameSave, job: JobId, now: number, today: string, taken: ReadonlySet<string>): GameSave {
  if (job === 'runner') return runNotes(save, taken)
  if (job === 'folder') return recycleShare(save)
  if (job === 'maker') {
    const folded = withSpare(save, (s) => foldPlane(s, `made-${now}`))
    return folded === save ? runStations(save) : folded
  }
  if (job === 'pilot') return fly(save, now, today)
  return paintStroke(save)
}

// ---------- Working ----------

const changeEmployee = (save: GameSave, job: JobId, change: Partial<Employee>): GameSave => ({
  ...save,
  employees: save.employees.map((e) => (e.job === job ? { ...e, ...change } : e)),
})

/** Null if they haven't been paid today and the coins aren't there. */
function payWage(save: GameSave, employee: Employee, today: string): GameSave | null {
  if (employee.paidFor !== null && employee.paidFor >= today) return save
  const { wage } = JOBS[employee.job]
  if (save.coins < wage) return null
  return changeEmployee({ ...save, coins: save.coins - wage }, employee.job, { paidFor: today })
}

/**
 * Everyone who's ready does one piece of work, and so do the factory lines. Called every few seconds while the app is open.
 * `taken` holds notes the main character is already fetching.
 */
export function work(save: GameSave, now: number, today: string, taken: ReadonlySet<string> = new Set()): GameSave {
  let next = save
  for (const { job } of save.employees) {
    const employee = next.employees.find((e) => e.job === job)!
    const rest = JOBS[job].seconds * 1000
    // A nextAt further off than one rest means the computer's clock was set back.
    if (!employee.on || (employee.nextAt > now && employee.nextAt <= now + rest)) continue
    const paid = payWage(next, employee, today)
    if (!paid) continue
    const done = doJob(paid, job, now, today, taken)
    if (done !== paid) next = changeEmployee(done, job, { nextAt: now + rest })
  }
  return runLines(next, now)
}

export type Mood = 'working' | 'idle' | 'unpaid' | 'off'

/** What someone is up to, for the staff list and their drawing. */
export function staffState(save: GameSave, employee: Employee, today: string): { mood: Mood; text: string } {
  const { job } = employee
  if (!employee.on) return { mood: 'off', text: 'Day off' }
  const idle = idleReason(save, job)
  if (idle) return { mood: 'idle', text: idle }
  if (!payWage(save, employee, today)) return { mood: 'unpaid', text: `Waiting for today's ${JOBS[job].wage} coins` }
  return { mood: 'working', text: 'Working' }
}

/** Why there's nothing to do, or null if there is. */
function idleReason(save: GameSave, job: JobId): string | null {
  const { keepNotes, share, sorted } = save.staff
  const spare = save.stockpile - keepNotes
  if (job === 'runner') return save.worldNotes.length > 0 ? null : 'No notes to fetch'
  if (job === 'folder') {
    if (Math.floor((save.totals.deposited - sorted) * share) < 1) return 'Waiting for new notes'
    return spare > 0 ? null : 'Leaving the last notes to you'
  }
  if (job === 'maker') {
    if (withSpare(save, (s) => foldPlane(s, '')) !== save || runStations(save) !== save) return null
    if (stationWork(save).length > 0) return 'Waiting for spare notes and coins'
    return save.planes.length >= spaces(save) ? 'Every space has a plane' : 'Waiting for spare notes'
  }
  if (job === 'painter') return paintingNow(save) ? null : 'Everything is painted'
  if (save.flights.length > 0) return null
  if (save.planes.length === 0) return 'Waiting for a plane'
  if (fly(save, 0, '') !== save) return null
  const customer = savingFor(save)
  if (customer) return `Saving notes and planes for ${customer.customer.replace(/^The /, 'the ')}`
  return spare > 0 ? 'No plane can make that trip' : 'Waiting for spare notes'
}

// ---------- Hiring and settings ----------

export const isHired = (save: GameSave, job: JobId) => save.employees.some((e) => e.job === job)

export const canHire = (save: GameSave, job: JobId) =>
  !isHired(save, job) && save.upgrades.includes(JOBS[job].needs) && save.coins >= JOBS[job].coins

/** The folder starts with notes that arrive from now on, not everything there ever was. */
const startFresh = (save: GameSave): GameSave => ({ ...save, staff: { ...save.staff, sorted: save.totals.deposited } })

export function hire(save: GameSave, job: JobId): GameSave {
  if (!canHire(save, job)) return save
  const { person, color, coins } = JOBS[job]
  const employee: Employee = { job, name: person, color, on: true, paidFor: null, nextAt: 0, claim: null }
  const next = { ...save, coins: save.coins - coins, employees: [...save.employees, employee] }
  return job === 'folder' ? startFresh(next) : next
}

export function setOnDuty(save: GameSave, job: JobId, on: boolean): GameSave {
  // A note someone was fetching goes back on offer.
  const next = changeEmployee(save, job, { on, claim: null })
  return job === 'folder' && on ? startFresh(next) : next
}

export function customizeEmployee(save: GameSave, job: JobId, change: { name?: string; color?: string }): GameSave {
  const name = change.name?.trim().slice(0, MAX_NAME)
  if (name === '' || (change.color !== undefined && !isColor(change.color))) return save
  return changeEmployee(save, job, { ...(name && { name }), ...(change.color && { color: change.color }) })
}

export function changeStaffSettings(save: GameSave, change: Partial<Omit<StaffSettings, 'sorted'>>): GameSave {
  const next = { ...save, staff: { ...save.staff, ...change } }
  return change.share === undefined ? next : startFresh(next)
}
