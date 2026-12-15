import {
  BIG_ORDERS,
  DESTINATIONS,
  FUEL_PER_KM,
  HANGAR_SPACES,
  HANGARS,
  isColor,
  MAX_NAME,
  MINUTES_PER_KM,
  NOTES_PER_PLANE,
  PARCELS_BETWEEN_BIG_ORDERS,
  PART_PRICES,
  PARTS,
  PAPER,
  PLANE_MARKS,
  PLANE_NAMES,
  SHOP_SPACES,
  STORY_ORDERS,
  type Destination,
  type OrderInfo,
  type PartId,
} from './catalog'
import type { Flight, GameSave, Order, Plane } from './types'

/** Pure rules for planes, parcels and orders. As in rules.ts, a refused move returns the same save. */

export const ability = (plane: Plane, part: PartId) => PARTS[part].levels[plane.parts[part]]!

/** How many parcels of this weight the plane can take that far. */
export function capacity(plane: Plane, cargo: { kg: number; km: number }): number {
  if (ability(plane, 'range') < cargo.km) return 0
  return Math.min(ability(plane, 'capacity'), Math.floor(ability(plane, 'lift') / cargo.kg))
}

export const isFlying = (save: GameSave, plane: Plane) => save.flights.some((f) => f.planeIds.includes(plane.id))
const planesHome = (save: GameSave) => save.planes.filter((p) => !isFlying(save, p))
export const spaces = (save: GameSave) =>
  SHOP_SPACES + HANGAR_SPACES * HANGARS.filter((id) => save.upgrades.includes(id)).length
export const deliveriesOpen = (save: GameSave) => save.upgrades.includes('open-sign')
export const orderInfo = (id: string): OrderInfo => [...STORY_ORDERS, ...BIG_ORDERS].find((o) => o.id === id)!
export const destination = (id: string): Destination | undefined => DESTINATIONS.find((d) => d.id === id)

// ---------- Building and upgrading ----------

export const canFold = (save: GameSave) =>
  deliveriesOpen(save) && save.stockpile >= NOTES_PER_PLANE && save.planes.length < spaces(save)

/** Why a plane can't be folded right now, in words for the player, or null if it can. */
export function whyNoFold(save: GameSave): string | null {
  if (!deliveriesOpen(save)) return 'Planes can be folded once the OPEN sign is up.'
  if (save.planes.length >= spaces(save)) return 'Every plane space is full. A hangar makes room for more.'
  if (save.stockpile < NOTES_PER_PLANE) {
    const has = save.stockpile === 1 ? 'there is 1' : `there are ${save.stockpile}`
    return `A plane takes ${NOTES_PER_PLANE} notes from the shop, and ${has}. Finish a task to earn more.`
  }
  return null
}

export function foldPlane(save: GameSave, id: string): GameSave {
  if (!canFold(save)) return save
  const name = PLANE_NAMES.find((n) => !save.planes.some((p) => p.name === n)) ?? 'Paper plane'
  const plane: Plane = {
    id,
    name,
    parts: { capacity: 0, lift: 0, range: 0, speed: 0, fuel: 0, landing: 0 },
    paint: { body: PAPER, trim: '#c8674f', mark: 'None' },
    reserved: false,
  }
  return {
    ...save,
    stockpile: save.stockpile - NOTES_PER_PLANE,
    planes: [...save.planes, plane],
    totals: { ...save.totals, folded: save.totals.folded + 1 },
  }
}

/** Painting and naming are free once there's a workshop. Returns the same save if nothing valid was given. */
export function customizePlane(save: GameSave, planeId: string, change: Partial<Plane['paint']> & { name?: string }): GameSave {
  const { name, ...paint } = change
  if (!save.upgrades.includes('plane-workshop')) return save
  if ([paint.body, paint.trim].some((c) => c !== undefined && !isColor(c))) return save
  if (paint.mark !== undefined && !PLANE_MARKS.includes(paint.mark)) return save
  if (name !== undefined && name.trim() === '') return save
  return changePlane(save, planeId, (p) => ({
    ...p,
    name: name === undefined ? p.name : name.trim().slice(0, MAX_NAME),
    paint: { ...p.paint, ...paint },
  }))
}

/** Price of the part's next level, or null at the top. */
export const partPrice = (plane: Plane, part: PartId) => PART_PRICES[plane.parts[part]] ?? null

export function canUpgradePart(save: GameSave, plane: Plane, part: PartId): boolean {
  const price = partPrice(plane, part)
  return (
    price !== null &&
    save.upgrades.includes('plane-workshop') &&
    !isFlying(save, plane) &&
    save.coins >= price.coins &&
    save.stockpile >= price.notes
  )
}

const changePlane = (save: GameSave, id: string, change: (plane: Plane) => Plane): GameSave => ({
  ...save,
  planes: save.planes.map((p) => (p.id === id ? change(p) : p)),
})

export function upgradePart(save: GameSave, planeId: string, part: PartId): GameSave {
  const plane = save.planes.find((p) => p.id === planeId)
  if (!plane || !canUpgradePart(save, plane, part)) return save
  const price = partPrice(plane, part)!
  return changePlane(
    { ...save, coins: save.coins - price.coins, stockpile: save.stockpile - price.notes },
    planeId,
    (p) => ({ ...p, parts: { ...p.parts, [part]: p.parts[part] + 1 } }),
  )
}

export const setReserved = (save: GameSave, planeId: string, reserved: boolean) =>
  changePlane(save, planeId, (p) => ({ ...p, reserved }))

// ---------- Flying ----------

/** Planes flying together wait for the slowest. */
export const flightMinutes = (planes: Plane[], km: number) =>
  km * MINUTES_PER_KM * (Math.max(...planes.map((p) => ability(p, 'speed'))) / 100)

/** What an everyday delivery earns, after tips and fuel. */
export function tripPay(plane: Plane, place: Destination, parcels: number) {
  const fare = place.coins * parcels
  const tips = Math.round((fare * ability(plane, 'landing')) / 100)
  const fuel = Math.round((place.km * parcels * FUEL_PER_KM * ability(plane, 'fuel')) / 100)
  return { tips, fuel, total: fare + tips - fuel }
}

interface Trip {
  planes: Plane[]
  parcels: number
}

export function takeOff(save: GameSave, target: string, km: number, trip: Trip, cost: { notes: number; pay: number }, id: string, now: number) {
  const flight: Flight = {
    id,
    target,
    planeIds: trip.planes.map((p) => p.id),
    parcels: trip.parcels,
    pay: cost.pay,
    leftAt: now,
    returnsAt: now + Math.round(flightMinutes(trip.planes, km) * 60_000),
  }
  return { ...save, stockpile: save.stockpile - cost.notes, flights: [...save.flights, flight] }
}

const levelSum = (plane: Plane) => Object.values(plane.parts).reduce((a, b) => a + b, 0)

/**
 * The best plane for an everyday delivery: the one that earns most, and the plainest if there's a tie. With `planeId`, only
 * that plane (the one the player tapped).
 */
export function planTrip(save: GameSave, place: Destination, planeId?: string): Trip | { problem: string } {
  if (planeId) {
    const chosen = save.planes.find((p) => p.id === planeId)
    if (!chosen) return { problem: 'No such plane' }
    if (isFlying(save, chosen)) return { problem: 'Out on a flight' }
    if (chosen.reserved) return { problem: 'In reserve for big orders' }
  }
  const free = planesHome(save).filter((p) => !p.reserved && (!planeId || p.id === planeId))
  if (free.length === 0) return { problem: save.planes.length === 0 ? 'Fold a plane first' : 'No plane free' }
  const able = free.filter((p) => capacity(p, place) > 0)
  if (able.length === 0) {
    return { problem: free.some((p) => ability(p, 'range') >= place.km) ? 'Needs more lift' : 'Needs more range' }
  }
  if (save.stockpile === 0) return { problem: 'Needs a note per parcel' }
  const load = (p: Plane) => Math.min(capacity(p, place), save.stockpile)
  const earns = (p: Plane) => tripPay(p, place, load(p)).total
  const plane = able.reduce((best, p) =>
    earns(p) > earns(best) || (earns(p) === earns(best) && levelSum(p) < levelSum(best)) ? p : best,
  )
  return { planes: [plane], parcels: load(plane) }
}

export function sendTrip(save: GameSave, placeId: string, flightId: string, now: number, planeId?: string): GameSave {
  const place = destination(placeId)
  if (!place || !deliveriesOpen(save)) return save
  const trip = planTrip(save, place, planeId)
  if ('problem' in trip) return save
  const pay = tripPay(trip.planes[0]!, place, trip.parcels).total
  return takeOff(save, placeId, place.km, trip, { notes: trip.parcels, pay }, flightId, now)
}

export const parcelsFlying = (save: GameSave, target: string) =>
  save.flights.filter((f) => f.target === target).reduce((sum, f) => sum + f.parcels, 0)

/**
 * Which planes would take an order, using as few as possible. Only all-at-once orders use reserved planes. `first` is a plane
 * to use before the others (the one the player tapped), if it can carry the order at all.
 */
export function planOrder(save: GameSave, order: Order, first?: string): Trip | { problem: string } {
  const info = orderInfo(order.id)
  const left = info.parcels - order.delivered - parcelsFlying(save, order.id)
  if (left === 0) return { problem: 'On its way' }

  const usable = (p: Plane) => capacity(p, info) > 0 && (info.allAtOnce || !p.reserved)
  const able = planesHome(save)
    .filter(usable)
    .sort((a, b) => Number(b.id === first) - Number(a.id === first) || capacity(b, info) - capacity(a, info))
  const room = able.reduce((sum, p) => sum + capacity(p, info), 0)
  if (info.allAtOnce && room < left) {
    return { problem: `The planes at home can take ${room} of ${left} parcels that far` }
  }
  if (room === 0) return { problem: save.planes.length === 0 ? 'Fold a plane first' : 'No plane free' }

  const notes = info.ownParcels ? Infinity : save.stockpile
  if (info.allAtOnce && notes < left) return { problem: `Needs ${left} notes, one per parcel` }
  if (notes === 0) return { problem: 'Needs a note per parcel' }

  const goal = Math.min(left, notes)
  const planes: Plane[] = []
  let parcels = 0
  for (const plane of able) {
    if (parcels >= goal) break
    planes.push(plane)
    parcels += capacity(plane, info)
  }
  return { planes, parcels: Math.min(parcels, goal) }
}

export function sendOrder(save: GameSave, orderId: string, flightId: string, now: number, first?: string): GameSave {
  const order = save.orders.find((o) => o.id === orderId)
  if (!order) return save
  const trip = planOrder(save, order, first)
  if ('problem' in trip) return save
  const info = orderInfo(orderId)
  return takeOff(save, orderId, info.km, trip, { notes: info.ownParcels ? 0 : trip.parcels, pay: 0 }, flightId, now)
}

/** Welcome home every plane that's back, and pay for what it delivered. */
export function land(save: GameSave, now: number): GameSave {
  const back = save.flights.filter((f) => f.returnsAt <= now)
  if (back.length === 0) return save
  let next: GameSave = { ...save, flights: save.flights.filter((f) => f.returnsAt > now) }
  for (const flight of back) {
    const place = destination(flight.target)
    next = {
      ...next,
      coins: next.coins + flight.pay,
      reputation: next.reputation + (flight.rep ?? (place ? place.reputation * flight.parcels : 0)),
      vipServed: next.vipServed + (flight.vip ? 1 : 0),
      orders: next.orders.map((o) => (o.id === flight.target ? { ...o, delivered: o.delivered + flight.parcels } : o)),
      totals: { ...next.totals, delivered: next.totals.delivered + flight.parcels },
    }
  }
  return nextBigOrder(payOrders(next))
}

function payOrders(save: GameSave): GameSave {
  let next = save
  for (const order of save.orders) {
    const info = orderInfo(order.id)
    if (order.delivered < info.parcels) continue
    const isBig = BIG_ORDERS.includes(info)
    next = {
      ...next,
      coins: next.coins + info.coins,
      reputation: next.reputation + info.reputation,
      orders: next.orders.filter((o) => o.id !== order.id),
      finishedOrders: isBig ? next.finishedOrders : [...next.finishedOrders, order.id],
      bigOrders: isBig
        ? { served: next.bigOrders.served + 1, nextAt: next.totals.delivered + PARCELS_BETWEEN_BIG_ORDERS }
        : next.bigOrders,
    }
  }
  return next
}

/** Bring in the next big-ticket customer, if there's a hangar and the last one is long served. */
export function nextBigOrder(save: GameSave): GameSave {
  const waiting = save.orders.some((o) => BIG_ORDERS.some((b) => b.id === o.id))
  if (waiting || !save.upgrades.includes('hangar') || save.totals.delivered < save.bigOrders.nextAt) return save
  const info = BIG_ORDERS[save.bigOrders.served % BIG_ORDERS.length]!
  return { ...save, orders: [...save.orders, { id: info.id, delivered: 0 }] }
}
