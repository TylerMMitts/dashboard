import { ALL_DONE_BONUS, COINS_PER_NOTE, PAPER, UPGRADES, type UpgradeId } from './catalog'
import { land, nextBigOrder } from './planes'
import { afterPurchase, storyLock, tellStory } from './story'
import type { GameSave, WorldNote } from './types'
import { NOTE_COLORS, NOTE_SPOTS, type SaleSign } from './world'

/**
 * The game's rules as pure functions: a save goes in, a new save comes out. If a move isn't allowed,
 * the very same object comes back, which callers read as "nothing happened".
 * Planes and deliveries are in planes.ts, decorating in items.ts, the story in story.ts.
 */

export function newGame(): GameSave {
  return {
    id: 'save',
    heroName: '',
    worldNotes: [],
    stockpile: 0,
    coins: 0,
    reputation: 0,
    planes: [],
    flights: [],
    orders: [],
    finishedOrders: [],
    bigOrders: { served: 0, nextAt: 0 },
    upgrades: [],
    items: [],
    look: {
      name: '',
      walls: PAPER,
      roof: PAPER,
      door: PAPER,
      awning: '#c8674f',
      wallpaper: { style: 'plain-wall', color: PAPER },
      floor: { style: 'bare-floor', color: PAPER },
    },
    styles: [],
    employees: [],
    staff: { keepNotes: 5, keepCoins: 50, share: 0.5, sorted: 0, destination: 'best', orders: true, theme: 'bright' },
    coats: {},
    stations: {},
    board: { day: '', sent: [] },
    vipServed: 0,
    museum: {},
    achievements: {},
    lettersRead: [],
    pinnedLetter: null,
    welcomed: '',
    lines: [],
    story: { act: 1, seen: [], showing: null },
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
  return tellStory({
    ...save,
    worldNotes: fillSpots(left),
    stockpile: save.stockpile + count,
    totals: { ...save.totals, deposited: save.totals.deposited + count },
  })
}

export function recycle(save: GameSave, notes: number): GameSave {
  if (!Number.isInteger(notes) || notes <= 0 || notes > save.stockpile) return save
  return {
    ...save,
    stockpile: save.stockpile - notes,
    coins: save.coins + notes * COINS_PER_NOTE,
    totals: { ...save.totals, recycled: save.totals.recycled + notes },
  }
}

export const upgradeInfo = (id: UpgradeId) => UPGRADES.find((u) => u.id === id)!

/** Not bought yet, and what it builds on is there. It may still be waiting on the story or on coins and notes. */
export function onOffer(save: GameSave, id: UpgradeId): boolean {
  const { needs } = upgradeInfo(id)
  return !save.upgrades.includes(id) && (!needs || save.upgrades.includes(needs))
}

/** What a for-sale sign offers right now. A sign with nothing on offer isn't shown. */
export const signOffers = (save: GameSave, sign: SaleSign) => sign.upgrades.filter((id) => onOffer(save, id))

export function canBuy(save: GameSave, id: UpgradeId): boolean {
  const upgrade = upgradeInfo(id)
  return (
    !save.upgrades.includes(id) &&
    (!upgrade.needs || save.upgrades.includes(upgrade.needs)) &&
    storyLock(save, id) === null &&
    save.coins >= upgrade.coins &&
    save.stockpile >= upgrade.notes
  )
}

export function buy(save: GameSave, id: UpgradeId): GameSave {
  if (!canBuy(save, id)) return save
  const upgrade = upgradeInfo(id)
  const next: GameSave = {
    ...save,
    coins: save.coins - upgrade.coins,
    stockpile: save.stockpile - upgrade.notes,
    upgrades: [...save.upgrades, id],
  }
  if (id === 'open-sign') next.orders = [...next.orders, { id: 'crane', delivered: 0 }]
  if (id === 'second-counter') next.orders = [...next.orders, { id: 'school', delivered: 0 }]
  // A first coat right away, so the purchase shows.
  if (id === 'paint-shop') next.look = { ...next.look, walls: '#f3d9b1', roof: '#c8674f', door: '#5b9a9a' }
  return afterPurchase(id === 'hangar' ? nextBigOrder(next) : next, id)
}

/** Collect every payment that's in. */
export function collect(save: GameSave, now: number): GameSave {
  const landed = land(save, now)
  return landed === save ? save : tellStory(landed)
}
