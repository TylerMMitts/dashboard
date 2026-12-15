import type { UpgradeId } from './catalog'

/**
 * Where things are. Positions are in tiles: x runs down-right on screen, y runs down-left.
 * Drawing code turns tiles into pixels (scene/iso.ts); nothing here knows about pixels.
 */
export interface Point {
  x: number
  y: number
}

/** Covers tiles x0 ≤ x < x1 and y0 ≤ y < y1. */
export interface Rect {
  x0: number
  y0: number
  x1: number
  y1: number
}

export const WORLD = { width: 26, height: 18 }
/** Streets start here. Items can't be placed beyond these lines. */
export const STREET_Y = 14
export const SIDE_STREET_X = 26

export const holds = (r: Rect, p: Point) => p.x >= r.x0 && p.x < r.x1 && p.y >= r.y0 && p.y < r.y1
export const overlaps = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1

// ---------- Buildings ----------

export type BuildingId = 'shop' | 'plane-workshop' | 'paint-shop' | 'hangar' | 'hangar-2' | 'hangar-3'

export interface Building {
  id: BuildingId
  rect: Rect
  /** The only way in or out: the tiles on either side of the doorway. */
  door: { inside: Point; outside: Point }
  /** Fixed furniture that Milo walks around. */
  fixtures: Rect[]
}

/** The shop at its largest. Nothing else may be put on this land, so it can always grow. */
export const SHOP_LAND: Rect = { x0: 3, y0: 3, x1: 10, y1: 10 }
/** The shop's front corner and door never move; it grows toward the back. */
export const DOOR = { inside: { x: 9, y: 7 }, outside: { x: 10, y: 7 } }
export const MILO_START: Point = { x: 11, y: 8 }
/** The folding table where new planes are made: in the shop's front corner, which is inside at every size. */
export const FOLDING_TABLE: Rect = { x0: 9, y0: 9, x1: 10, y1: 10 }
/** The recycling bin outside, by the shop's door wall. Kept clear of furniture like building land. */
export const RECYCLING_BIN: Rect = { x0: 10, y0: 9, x1: 11, y1: 10 }
/** Where to stand to fold, best first. */
export const FOLD_SPOTS: Point[] = [{ x: 9, y: 8 }, { x: 8, y: 9 }]

export const shopRect = (upgrades: UpgradeId[]): Rect => ({
  ...SHOP_LAND,
  x0: upgrades.includes('wider-shop') ? 3 : 5,
  y0: upgrades.includes('deeper-shop') ? 3 : 5,
})

const hangar = (id: BuildingId, x0: number, y0: number): Building => ({
  id,
  rect: { x0, y0, x1: x0 + 4, y1: y0 + 4 },
  door: { inside: { x: x0 + 2, y: y0 + 3 }, outside: { x: x0 + 2, y: y0 + 4 } },
  // Planes fill the back; Milo can stand along the front.
  fixtures: [{ x0, y0, x1: x0 + 4, y1: y0 + 3 }],
})

const OTHER_BUILDINGS: Building[] = [
  {
    id: 'plane-workshop',
    rect: { x0: 12, y0: 0, x1: 16, y1: 3 },
    door: { inside: { x: 13, y: 2 }, outside: { x: 13, y: 3 } },
    fixtures: [{ x0: 12, y0: 0, x1: 16, y1: 1 }],
  },
  {
    id: 'paint-shop',
    rect: { x0: 23, y0: 6, x1: 26, y1: 9 },
    door: { inside: { x: 24, y: 8 }, outside: { x: 24, y: 9 } },
    fixtures: [{ x0: 23, y0: 6, x1: 26, y1: 7 }],
  },
  hangar('hangar', 17, 0),
  hangar('hangar-2', 22, 0),
  hangar('hangar-3', 0, 10),
]

/** Solid things with no inside. */
export const STALL: Rect = { x0: 12, y0: 5, x1: 14, y1: 6 }
/** Where the first two planes stand, before there's a hangar. */
export const PLANE_PADS: Rect[] = [
  { x0: 10, y0: 0, x1: 12, y1: 1 },
  { x0: 8, y0: 0, x1: 10, y1: 1 },
]

/** Beyond the side street, where Milo can't walk. The rival's building later becomes the Factory Floor. */
export const ACROSS: Rect = { x0: 29, y0: 3, x1: 33, y1: 7 }
export const PET_SHOP_LOT: Rect = { x0: 29, y0: 10, x1: 32, y1: 12 }

export const buildings = (upgrades: UpgradeId[]): Building[] => [
  { id: 'shop', rect: shopRect(upgrades), door: DOOR, fixtures: [FOLDING_TABLE] },
  ...OTHER_BUILDINGS.filter((b) => upgrades.includes(b.id as UpgradeId)),
]

// ---------- For-sale signs ----------

/** A for-sale sign, and the upgrades bought there. */
export interface SaleSign {
  id: string
  /** Where it stands, in tiles. Signs aren't solid: they stand on land kept free anyway. */
  at: Point
  upgrades: UpgradeId[]
}

/** On the front row of an empty lot, in the middle. */
const frontOf = (r: Rect): Point => ({ x: (r.x0 + r.x1 - 1) / 2, y: r.y1 - 1 })
const lot = (id: BuildingId) => OTHER_BUILDINGS.find((b) => b.id === id)!.rect

/** Every upgrade is bought at exactly one sign: the shop's own by its door, buildings on their lots. */
export const SALE_SIGNS: SaleSign[] = [
  { id: 'shop', at: { x: 11, y: 6 }, upgrades: ['open-sign', 'awning', 'wider-shop', 'deeper-shop'] },
  { id: 'plane-workshop', at: frontOf(lot('plane-workshop')), upgrades: ['plane-workshop'] },
  { id: 'second-counter', at: frontOf(STALL), upgrades: ['second-counter'] },
  { id: 'paint-shop', at: frontOf(lot('paint-shop')), upgrades: ['paint-shop'] },
  { id: 'hangar', at: frontOf(lot('hangar')), upgrades: ['hangar'] },
  { id: 'hangar-2', at: frontOf(lot('hangar-2')), upgrades: ['hangar-2'] },
  { id: 'hangar-3', at: frontOf(lot('hangar-3')), upgrades: ['hangar-3'] },
  // In front of the rival's building, across the side street.
  { id: 'factory-floor', at: { x: (ACROSS.x0 + ACROSS.x1 - 1) / 2, y: ACROSS.y1 }, upgrades: ['factory-floor'] },
]

/** The middle of the hiring board on the shop's door wall (outside it, the wall is at x 9.5). Matches buildings.tsx. */
export const HIRING_BOARD = { x: 9.5, y: 5.5, z: 1.35 }

/** The middle of the workbench along the Plane Workshop's back wall, where planes are upgraded. Matches buildings.tsx. */
export const WORKBENCH = (() => {
  const { x0, x1, y0 } = lot('plane-workshop')
  return { x: (x0 - 0.3 + x1 - 0.8) / 2, y: y0, z: 0.62 }
})()

/** Land kept free for buildings, whether they stand yet or not. */
export const LOTS: Rect[] = [SHOP_LAND, STALL, RECYCLING_BIN, { x0: 11, y0: 6, x1: 12, y1: 7 } /* the shop's for-sale sign */, ...PLANE_PADS, ...OTHER_BUILDINGS.map((b) => b.rect)]
export const DOORSTEPS: Point[] = [DOOR.outside, ...OTHER_BUILDINGS.map((b) => b.door.outside)]

// ---------- Notes ----------

/** Where notes land: a loose scatter on the grass, right of the shop. */
export const NOTE_SPOTS: Point[] = [
  { x: 13, y: 8 }, { x: 15, y: 7 }, { x: 14, y: 10 }, { x: 17, y: 8 }, { x: 16, y: 11 }, { x: 18, y: 10 },
  { x: 19, y: 7 }, { x: 13, y: 12 }, { x: 20, y: 9 }, { x: 17, y: 6 }, { x: 20, y: 12 }, { x: 21, y: 6 },
]

export const NOTE_COLORS = ['#f6e08a', '#f3b6c0', '#a9d8c8', '#b5cdef', '#f5c592']

// ---------- Walking ----------

/** Whether Milo can step from one tile to the next, in any of eight directions. */
export type CanStep = (from: Point, to: Point) => boolean

/** `solid` is everything placed that can't be walked over. */
export function makeCanStep(upgrades: UpgradeId[], solid: Rect[]): CanStep {
  const standing = buildings(upgrades)
  const blocks = [...solid, ...standing.flatMap((b) => b.fixtures), ...PLANE_PADS, RECYCLING_BIN]
  if (upgrades.includes('second-counter')) blocks.push(STALL)
  const world: Rect = { x0: 0, y0: 0, x1: WORLD.width, y1: WORLD.height }

  const free = (p: Point) => holds(world, p) && !blocks.some((r) => holds(r, p))
  const room = (p: Point) => standing.find((b) => holds(b.rect, p))
  const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y

  /** One step along x or y. Walls can be crossed only at a door. */
  const straight = (a: Point, b: Point) => {
    if (!free(b)) return false
    const [from, to] = [room(a), room(b)]
    if (from === to) return true
    const through = ({ door }: Building) =>
      (same(a, door.inside) && same(b, door.outside)) || (same(a, door.outside) && same(b, door.inside))
    return (from !== undefined && through(from)) || (to !== undefined && through(to))
  }

  return (from, to) => {
    if (from.x === to.x || from.y === to.y) return straight(from, to)
    // No cutting corners: both ways around a diagonal must be open.
    const [a, b] = [{ x: to.x, y: from.y }, { x: from.x, y: to.y }]
    return straight(from, a) && straight(a, to) && straight(from, b) && straight(b, to)
  }
}

const NEIGHBORS = [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ dx, dy }))).filter(({ dx, dy }) => dx || dy)
const tileId = (p: Point) => p.y * WORLD.width + p.x

/** Shortest walk between two tiles, excluding the start. Null if there's no way. */
export function findPath(from: Point, to: Point, canStep: CanStep): Point[] | null {
  const cameFrom = new Map<number, Point | null>([[tileId(from), null]])
  const best = new Map<number, number>([[tileId(from), 0]])
  const open = [{ point: from, cost: 0 }]

  while (open.length > 0) {
    // The map is small, so a linear scan for the cheapest tile beats maintaining a heap.
    const { point, cost } = open.splice(open.reduce((min, n, i) => (n.cost < open[min]!.cost ? i : min), 0), 1)[0]!
    if (point.x === to.x && point.y === to.y) {
      const path: Point[] = []
      for (let p: Point | null = point; p && cameFrom.get(tileId(p)) !== null; p = cameFrom.get(tileId(p)) ?? null) path.unshift(p)
      return path
    }
    for (const { dx, dy } of NEIGHBORS) {
      const step = { x: point.x + dx, y: point.y + dy }
      const stepCost = cost + Math.hypot(dx, dy)
      if (stepCost >= (best.get(tileId(step)) ?? Infinity) || !canStep(point, step)) continue
      best.set(tileId(step), stepCost)
      cameFrom.set(tileId(step), point)
      open.push({ point: step, cost: stepCost })
    }
  }
  return null
}

/** Every tile that can be walked to from a starting point. */
export function reachable(from: Point, canStep: CanStep): (p: Point) => boolean {
  const seen = new Set([tileId(from)])
  const open = [from]
  for (let p = open.pop(); p; p = open.pop()) {
    for (const { dx, dy } of NEIGHBORS) {
      const step = { x: p.x + dx, y: p.y + dy }
      if (dx && dy) continue // straight steps reach everything diagonal ones do
      if (seen.has(tileId(step)) || !canStep(p, step)) continue
      seen.add(tileId(step))
      open.push(step)
    }
  }
  return (p) => seen.has(tileId(p))
}
