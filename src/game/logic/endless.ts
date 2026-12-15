import { DESTINATIONS, type Destination } from './catalog'
import { ability, deliveriesOpen, planTrip, takeOff } from './planes'
import { deposit } from './rules'
import type { GameSave, Plane } from './types'

/**
 * Endless mode, after the Factory Floor: a delivery board that changes every day, and VIP customers who
 * come with reputation. Every parcel still costs a note. Also the welcome back on the first visit of a day.
 */

export const BOARD_SIZE = 3
/** Reputation at which the last board slot, then the last two, are VIPs. */
export const VIP_AT = [60, 200]
const VIP_BONUS = 1.5
const VIP_REPUTATION = 3

const CUSTOMERS = [
  'the bakery', 'the florist', 'the town hall', 'the post office', 'the tea room', 'the bookshop', 'the school',
  'the bike shop', 'the old mill', 'the choir', 'the toy maker', 'the fishmonger', 'the clock mender', 'the hat shop',
]
const VIPS = ['the mayor', 'a film crew', 'the museum curator', 'the Duchess of Fold', 'a famous origami artist', 'the harbor master']

export const isEndless = (save: GameSave) => save.story.act === 5

export interface BoardJob {
  slot: number
  place: Destination
  customer: string
  parcels: number
  /** Extra pay on the fare, in percent. */
  bonus: number
  vip: boolean
}

/** A small seeded random generator, so a day always gets the same board. */
function seeded(text: string) {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

export const vipSlots = (save: GameSave) => VIP_AT.filter((r) => save.reputation >= r).length

/** Today's board. The same day always gives the same places and customers. */
export function boardFor(save: GameSave, day: string): BoardJob[] {
  const random = seeded(`board ${day}`)
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)]!
  const places = [...DESTINATIONS].sort(() => random() - 0.5).slice(0, BOARD_SIZE).sort((a, b) => a.km - b.km)
  const vips = vipSlots(save)
  return places.map((place, slot) => {
    const vip = slot >= BOARD_SIZE - vips
    const customer = pick(CUSTOMERS)
    const vipName = pick(VIPS)
    return {
      slot,
      place,
      customer: vip ? vipName : customer,
      parcels: 3 + Math.floor(random() * 6),
      bonus: 30 + 10 * Math.floor(random() * 8),
      vip,
    }
  })
}

/** Parcels already sent for a job today. */
export const sentToday = (save: GameSave, day: string, slot: number) => (save.board.day === day ? (save.board.sent[slot] ?? 0) : 0)

/** What a board flight earns, after tips and fuel. */
export function boardPay(plane: Plane, job: BoardJob, parcels: number) {
  const fare = Math.round(job.place.coins * (1 + job.bonus / 100) * (job.vip ? VIP_BONUS : 1) * parcels)
  const tips = Math.round((fare * ability(plane, 'landing')) / 100)
  const fuel = Math.round((job.place.km * parcels * 2 * ability(plane, 'fuel')) / 100)
  return { tips, fuel, total: fare + tips - fuel }
}

export function planBoard(save: GameSave, job: BoardJob, day: string, planeId?: string) {
  const left = job.parcels - sentToday(save, day, job.slot)
  if (left <= 0) return { problem: 'All sent' }
  return planTrip({ ...save, stockpile: Math.min(save.stockpile, left) }, job.place, planeId)
}

export function sendBoard(save: GameSave, slot: number, day: string, flightId: string, now: number, planeId?: string): GameSave {
  const job = boardFor(save, day)[slot]
  if (!job || !isEndless(save) || !deliveriesOpen(save)) return save
  const trip = planBoard(save, job, day, planeId)
  if ('problem' in trip) return save
  const pay = boardPay(trip.planes[0]!, job, trip.parcels).total
  const flown = takeOff(save, `board-${slot}`, job.place.km, trip, { notes: trip.parcels, pay }, flightId, now)
  const sent = Array.from({ length: BOARD_SIZE }, (_, i) => sentToday(save, day, i) + (i === slot ? trip.parcels : 0))
  const reputation = job.place.reputation * (job.vip ? VIP_REPUTATION : 1) * trip.parcels
  return {
    ...flown,
    flights: flown.flights.map((f) => (f.id === flightId ? { ...f, rep: reputation, vip: job.vip, label: job.customer } : f)),
    board: { day, sent },
  }
}

/** The best-paying board job any plane can take now, per note. For the pilot. */
export function bestBoardJob(save: GameSave, day: string): number | null {
  if (!isEndless(save)) return null
  let best: { slot: number; pay: number } | null = null
  for (const job of boardFor(save, day)) {
    const trip = planBoard(save, job, day)
    if ('problem' in trip) continue
    const pay = boardPay(trip.planes[0]!, job, trip.parcels).total / trip.parcels
    if (!best || pay > best.pay) best = { slot: job.slot, pay }
  }
  return best?.slot ?? null
}

// ---------- Welcome back ----------

/** Notes are waiting on the first visit of the day. */
export const welcomeBack = (save: GameSave, day: string) => save.welcomed !== day && save.worldNotes.length > 0

/** Brings in every waiting note at once, even more than fit on the grass. */
export const bringAllIn = (save: GameSave, day: string): GameSave =>
  ({ ...deposit(save, save.worldNotes.map((n) => n.id)), welcomed: day })

export const skipWelcome = (save: GameSave, day: string): GameSave => ({ ...save, welcomed: day })
