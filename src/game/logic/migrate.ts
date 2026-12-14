import type { PartId, PlaneMark, UpgradeId } from './catalog'
import { itemInfo, placeItem, type ItemKind } from './items'
import { newGame } from './rules'
import type { Flight, GameSave, Plane, Spot } from './types'

/** Converts older saves. Each step takes a save from one database version to the next. */

// ---------- Version 3 → 4: planes were a number, and each was used once ----------

export interface SaveV3 extends Pick<GameSave, 'worldNotes' | 'stockpile' | 'coins' | 'reputation' | 'totals'> {
  planes: number
  deliveries: { destination: string }[]
  upgrades: string[]
}

const OLD_PAYOUTS: Record<string, readonly [coins: number, reputation: number]> = {
  park: [4, 1],
  library: [6, 1],
  harbor: [9, 2],
}

/** Old planes turn back into notes (1 note made 2), and flights still out are paid straight away. */
export function toV4(old: SaveV3): SaveV4 {
  const payouts = old.deliveries.map((d) => OLD_PAYOUTS[d.destination] ?? ([0, 0] as const))
  return {
    ...newGame(),
    worldNotes: old.worldNotes,
    stockpile: old.stockpile + Math.ceil(old.planes / 2),
    coins: old.coins + payouts.reduce((sum, [coins]) => sum + coins, 0),
    reputation: old.reputation + payouts.reduce((sum, [, reputation]) => sum + reputation, 0),
    planes: [],
    flights: [],
    upgrades: old.upgrades,
    orders: old.upgrades.includes('open-sign') ? [{ id: 'crane', delivered: 0 }] : [],
    totals: { ...old.totals, folded: 0, delivered: 0 },
  }
}

// ---------- Version 4 → 5: decorations had fixed places, and planes had four parts ----------

type OldPart = 'hold' | 'frame' | 'wings' | 'wax'

export interface SaveV4 extends Omit<GameSave, 'planes' | 'flights' | 'upgrades' | 'items' | 'look' | 'styles'> {
  planes: (Omit<Plane, 'parts' | 'paint'> & { parts: Record<OldPart, number> })[]
  flights: Omit<Flight, 'pay'>[]
  upgrades: string[]
  petItems?: ItemKind[]
  /** Indexes into the colors below. */
  paint?: { walls: number; roof: number } | null
}

const OLD_WALLS = ['#f3d9b1', '#cfe0c3', '#c6dbe8', '#efc9c4', '#faf8f2']
const OLD_ROOFS = ['#c8674f', '#5f8a6b', '#4f7393', '#8a6a9c', '#faf8f2']
/** Net coins per parcel before fuel existed. */
const OLD_PAY: Record<string, number> = { park: 8, library: 10, harbor: 13, observatory: 17, island: 22 }
/** The old third level of range and speed matches today's fourth. */
const stretch = (level: number) => (level === 3 ? 4 : level)

const floor = (x: number, y: number): Spot => ({ on: 'floor', x, y })
/** Where decorations bought before version 5 go, near where they used to be. */
const OLD_DECORATIONS: [ItemKind, Spot][] = [
  ['flower-pot', floor(10, 5)],
  ['bench', floor(5, 11)],
  ['street-lamp', floor(12, 12)],
  ['cushion', floor(8, 11)],
  ['cat', floor(8, 11)],
  ['kennel', floor(9, 12)],
  ['dog', floor(10, 10)],
  ['rabbit', floor(4, 12)],
  ['duck', floor(5, 13)],
  ['tortoise', floor(11, 13)],
  ['parrot', floor(7, 13)],
  ['ball', floor(11, 10)],
  ['bowl', floor(11, 9)],
]
const PLACEABLE = new Set<string>(['flower-pot', 'bench', 'street-lamp'])

export function toV5(old: SaveV4): GameSave {
  const { petItems = [], paint = null, upgrades, planes, flights, ...same } = old
  const owned = new Set<string>([...petItems, ...upgrades.filter((id) => PLACEABLE.has(id))])
  const fresh = newGame()
  let save: GameSave = {
    ...same,
    upgrades: upgrades.filter((id) => !PLACEABLE.has(id)) as UpgradeId[],
    planes: planes.map((p) => ({
      ...p,
      parts: {
        capacity: p.parts.hold,
        lift: p.parts.frame,
        range: stretch(p.parts.wings),
        speed: stretch(p.parts.wax),
        fuel: 0,
        landing: 0,
      } satisfies Record<PartId, number>,
      paint: { body: fresh.look.walls, trim: '#c8674f', mark: 'None' satisfies PlaneMark },
    })),
    flights: flights.map((f) => ({ ...f, pay: (OLD_PAY[f.target] ?? 0) * f.parcels })),
    look: paint ? { ...fresh.look, walls: OLD_WALLS[paint.walls]!, roof: OLD_ROOFS[paint.roof]! } : fresh.look,
    items: [],
    styles: [],
  }
  for (const [kind, at] of OLD_DECORATIONS) {
    if (!owned.has(kind)) continue
    const id = `kept-${kind}`
    save = { ...save, items: [...save.items, { id, kind, color: itemInfo(kind).color, turned: false, at: null }] }
    save = placeItem(save, id, at)
  }
  return save
}
