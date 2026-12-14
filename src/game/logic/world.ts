import type { PetItemId, UpgradeId } from './catalog'

/**
 * Where things are. Positions are in tiles: x runs down-right on screen, y runs down-left.
 * Drawing code turns tiles into pixels (scene/iso.ts); nothing here knows about pixels.
 */
export interface Point {
  x: number
  y: number
}

export const WORLD = { width: 18, height: 14 }

/** The shop covers tiles x0 ≤ x < x1 and y0 ≤ y < y1. Its door is in the x1 wall. */
export const SHOP = { x0: 4, y0: 3, x1: 8, y1: 7 }

/** The tile outside the door, where Milo drops off notes. */
export const DOOR: Point = { x: 8, y: 5 }
export const MILO_START: Point = { x: 9, y: 6 }

/** Where notes land: a loose grid on the grass, right of the shop. */
export const NOTE_SPOTS: Point[] = [
  { x: 11, y: 6 },
  { x: 13, y: 7 },
  { x: 12, y: 4 },
  { x: 14, y: 5 },
  { x: 11, y: 8 },
  { x: 15, y: 8 },
  { x: 13, y: 9 },
  { x: 14, y: 3 },
  { x: 16, y: 6 },
  { x: 12, y: 2 },
  { x: 16, y: 4 },
  { x: 11, y: 3 },
]

export const NOTE_COLORS = ['#f6e08a', '#f3b6c0', '#a9d8c8', '#b5cdef', '#f5c592']

/** The rival's building, beyond the side street where Milo can't walk. Later the Factory Floor. */
export const ACROSS = { x0: 20, y0: 3, x1: 24, y1: 7 }

export const PET_SHOP_LOT = { x0: 20, y0: 9, x1: 23, y1: 11 }

/** Where pets and their things are. They don't block Milo. */
export const PET_SPOTS: Record<PetItemId, Point> = {
  cat: { x: 7, y: 8 },
  dog: { x: 9, y: 8 },
  rabbit: { x: 3, y: 8 },
  duck: { x: 4, y: 10 },
  tortoise: { x: 11, y: 10 },
  parrot: { x: 6, y: 10 },
  ball: { x: 10, y: 9 },
  bowl: { x: 10, y: 8 },
  cushion: { x: 7, y: 8 },
  kennel: { x: 8, y: 9 },
}

interface Footprint {
  x: number
  y: number
  /** Size in tiles. */
  w: number
  d: number
}

/** Ground taken up by each upgrade, once bought. Those not listed hang on the shop. */
export const FOOTPRINTS: Partial<Record<UpgradeId, Footprint>> = {
  'flower-pot': { x: 8, y: 4, w: 1, d: 1 },
  bench: { x: 5, y: 8, w: 2, d: 1 },
  'street-lamp': { x: 13, y: 10, w: 1, d: 1 },
  'plane-workshop': { x: 0, y: 3, w: 3, d: 3 },
  'second-counter': { x: 9, y: 3, w: 2, d: 1 },
  'paint-shop': { x: 16, y: 0, w: 2, d: 2 },
  hangar: { x: 9, y: 0, w: 2, d: 2 },
  'hangar-2': { x: 13, y: 0, w: 2, d: 2 },
  'hangar-3': { x: 1, y: 8, w: 2, d: 2 },
}

const inShop = (x: number, y: number) => x >= SHOP.x0 && x < SHOP.x1 && y >= SHOP.y0 && y < SHOP.y1

export function isBlocked(x: number, y: number, upgrades: UpgradeId[]): boolean {
  if (x < 0 || y < 0 || x >= WORLD.width || y >= WORLD.height || inShop(x, y)) return true
  return upgrades.some((id) => {
    const f = FOOTPRINTS[id]
    return f && x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.d
  })
}

/** Is this point nearer the viewer than the shop? Decides whether it's drawn over or behind it. */
export const inFrontOfShop = (p: Point) => p.x >= SHOP.x1 || p.y >= SHOP.y1

/** Shortest walk between two tiles, excluding the start. Null if there's no way. */
export function findPath(from: Point, to: Point, blocked: (x: number, y: number) => boolean): Point[] | null {
  if (blocked(to.x, to.y)) return null
  const id = (p: Point) => p.y * WORLD.width + p.x
  const cameFrom = new Map<number, Point | null>([[id(from), null]])
  const open = [{ point: from, cost: 0 }]
  const best = new Map<number, number>([[id(from), 0]])

  while (open.length > 0) {
    // The map is tiny, so a linear scan for the cheapest tile beats maintaining a heap.
    const next = open.splice(open.reduce((min, n, i) => (n.cost < open[min]!.cost ? i : min), 0), 1)[0]!
    const { point, cost } = next
    if (point.x === to.x && point.y === to.y) {
      const path: Point[] = []
      for (let p: Point | null = point; p && cameFrom.get(id(p)) !== null; p = cameFrom.get(id(p)) ?? null) path.unshift(p)
      return path
    }
    for (const dx of [-1, 0, 1]) {
      for (const dy of [-1, 0, 1]) {
        if (dx === 0 && dy === 0) continue
        const step = { x: point.x + dx, y: point.y + dy }
        // No cutting corners: both tiles beside a diagonal step must be free.
        if (blocked(step.x, step.y) || blocked(point.x + dx, point.y) || blocked(point.x, point.y + dy)) continue
        const stepCost = cost + Math.hypot(dx, dy)
        if (stepCost >= (best.get(id(step)) ?? Infinity)) continue
        best.set(id(step), stepCost)
        cameFrom.set(id(step), point)
        open.push({ point: step, cost: stepCost })
      }
    }
  }
  return null
}
