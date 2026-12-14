import { ALL_DONE_BONUS, COINS_PER_NOTE, PAINTS, PET_SHOP, UPGRADES, type PetItemId, type UpgradeId } from './catalog'
import { land, nextBigOrder } from './planes'
import { afterPurchase, storyLock, tellStory } from './story'
import type { GameSave, WorldNote } from './types'
import { NOTE_COLORS, NOTE_SPOTS } from './world'

/**
 * The game's rules as pure functions: a save goes in, a new save comes out. If a move isn't allowed,
 * the very same object comes back, which callers read as "nothing happened".
 * Planes and deliveries are in planes.ts, the story in story.ts.
 */

export function newGame(): GameSave {
  return {
    id: 'save',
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
    petItems: [],
    paint: null,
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
  if (id === 'paint-shop') next.paint = { walls: 0, roof: 0 }
  return afterPurchase(id === 'hangar' ? nextBigOrder(next) : next, id)
}

export function buyPetItem(save: GameSave, id: PetItemId): GameSave {
  const { coins } = PET_SHOP.find((item) => item.id === id)!
  if (save.petItems.includes(id) || !save.upgrades.includes('open-sign') || save.coins < coins) return save
  return { ...save, coins: save.coins - coins, petItems: [...save.petItems, id] }
}

export function paintShop(save: GameSave, part: 'walls' | 'roof', color: number): GameSave {
  if (!save.paint || !PAINTS[part][color] || save.paint[part] === color) return save
  return { ...save, paint: { ...save.paint, [part]: color } }
}

/** Collect every payment that's in. */
export function collect(save: GameSave, now: number): GameSave {
  const landed = land(save, now)
  return landed === save ? save : tellStory(landed)
}
