import {
  ALL_DONE_BONUS,
  COINS_PER_NOTE,
  DESTINATIONS,
  PLANES_PER_NOTE,
  UPGRADES,
  type UpgradeId,
} from './catalog'
import type { GameSave, WorldNote } from './types'
import { NOTE_COLORS, NOTE_SPOTS } from './world'

/**
 * The game's rules as pure functions: a save goes in, a new save comes out. If a move isn't allowed,
 * the very same object comes back, which callers read as "nothing happened".
 */

export function newGame(): GameSave {
  return {
    id: 'save',
    worldNotes: [],
    stockpile: 0,
    coins: 0,
    reputation: 0,
    planes: 0,
    deliveries: [],
    upgrades: [],
    totals: { deposited: 0, recycled: 0, folded: 0, delivered: 0 },
  }
}

/** Give waiting notes the free spots on the grass, oldest first. */
function fillSpots(notes: WorldNote[]): WorldNote[] {
  const taken = new Set(notes.map((n) => n.spot))
  const free = NOTE_SPOTS.map((_, i) => i).filter((i) => !taken.has(i))
  return notes.map((n) => (n.spot === -1 && free.length > 0 ? { ...n, spot: free.shift()! } : n))
}

export function dropNote(save: GameSave, id: string, title: string): GameSave {
  // Cycle the colors by how many notes have ever existed, so neighbors differ.
  const color = (save.totals.deposited + save.worldNotes.length) % NOTE_COLORS.length
  return { ...save, worldNotes: fillSpots([...save.worldNotes, { id, title, color, spot: -1 }]) }
}

export const payAllDoneBonus = (save: GameSave): GameSave => ({ ...save, coins: save.coins + ALL_DONE_BONUS })

export function deposit(save: GameSave, ids: string[]): GameSave {
  const left = save.worldNotes.filter((n) => !ids.includes(n.id))
  const count = save.worldNotes.length - left.length
  if (count === 0) return save
  return {
    ...save,
    worldNotes: fillSpots(left),
    stockpile: save.stockpile + count,
    totals: { ...save.totals, deposited: save.totals.deposited + count },
  }
}

const canSpend = (save: GameSave, notes: number) => Number.isInteger(notes) && notes > 0 && notes <= save.stockpile

export function recycle(save: GameSave, notes: number): GameSave {
  if (!canSpend(save, notes)) return save
  return {
    ...save,
    stockpile: save.stockpile - notes,
    coins: save.coins + notes * COINS_PER_NOTE,
    totals: { ...save.totals, recycled: save.totals.recycled + notes },
  }
}

export function foldPlanes(save: GameSave, notes: number): GameSave {
  if (!canSpend(save, notes)) return save
  const planes = notes * PLANES_PER_NOTE
  return {
    ...save,
    stockpile: save.stockpile - notes,
    planes: save.planes + planes,
    totals: { ...save.totals, folded: save.totals.folded + planes },
  }
}

export function canBuy(save: GameSave, id: UpgradeId): boolean {
  const upgrade = UPGRADES.find((u) => u.id === id)!
  return (
    !save.upgrades.includes(id) &&
    (!upgrade.needs || save.upgrades.includes(upgrade.needs)) &&
    save.coins >= upgrade.coins &&
    save.stockpile >= upgrade.notes
  )
}

export function buy(save: GameSave, id: UpgradeId): GameSave {
  if (!canBuy(save, id)) return save
  const upgrade = UPGRADES.find((u) => u.id === id)!
  return {
    ...save,
    coins: save.coins - upgrade.coins,
    stockpile: save.stockpile - upgrade.notes,
    upgrades: [...save.upgrades, id],
  }
}

export const deliveriesOpen = (save: GameSave) => save.upgrades.includes('open-sign')

/** One plane per trip. The plane is used up; the payout comes when it's collected. */
export function sendPlane(save: GameSave, destinationId: string, deliveryId: string, now: number): GameSave {
  const destination = DESTINATIONS.find((d) => d.id === destinationId)
  if (!destination || save.planes < 1 || !deliveriesOpen(save)) return save
  const returnsAt = now + destination.minutes * 60_000
  return {
    ...save,
    planes: save.planes - 1,
    deliveries: [...save.deliveries, { id: deliveryId, destination: destinationId, returnsAt }],
  }
}

/** Collect every delivery that's back. */
export function collect(save: GameSave, now: number): GameSave {
  const back = save.deliveries.filter((d) => d.returnsAt <= now)
  if (back.length === 0) return save
  const trips = back.map((d) => DESTINATIONS.find((place) => place.id === d.destination)!)
  return {
    ...save,
    deliveries: save.deliveries.filter((d) => d.returnsAt > now),
    coins: save.coins + trips.reduce((sum, t) => sum + t.coins, 0),
    reputation: save.reputation + trips.reduce((sum, t) => sum + t.reputation, 0),
    totals: { ...save.totals, delivered: save.totals.delivered + back.length },
  }
}
