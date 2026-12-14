import type { Point } from '../logic/world'

/** Half the width and height of a ground tile, in scene pixels. */
export const HALF_W = 34
export const HALF_H = 17
/** Scene pixels per tile of height. */
const RISE = 34

/** Tile position (and height above ground) to scene pixels. */
export function toScreen(x: number, y: number, z = 0): [number, number] {
  return [(x - y) * HALF_W, (x + y) * HALF_H - z * RISE]
}

/** Scene pixels back to the tile under them, at ground level. */
export function toTile(sx: number, sy: number): Point {
  return { x: Math.round((sx / HALF_W + sy / HALF_H) / 2), y: Math.round((sy / HALF_H - sx / HALF_W) / 2) }
}

type P3 = [x: number, y: number, z?: number]

/** Repeatable pseudo-random number from -1 to 1, so wobbles don't flicker between renders. */
function noise(seed: number): number {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return (n - Math.floor(n)) * 2 - 1
}

/** A hand-drawn line through tile-space points: each segment bows slightly to one side. */
export function sketch(points: P3[], { closed = false, wobble = 1.6, seed = 1 } = {}): string {
  const screen = points.map(([x, y, z]) => toScreen(x, y, z))
  const ends = closed ? [...screen, screen[0]!] : screen
  return (
    ends
      .map(([x, y], i) => {
        if (i === 0) return `M${x.toFixed(1)} ${y.toFixed(1)}`
        const [px, py] = ends[i - 1]!
        const bow = noise(seed * 31 + i * 7 + x + py) * wobble
        const length = Math.hypot(x - px, y - py) || 1
        const mx = (x + px) / 2 - ((y - py) / length) * bow
        const my = (y + py) / 2 + ((x - px) / length) * bow
        return `Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
      })
      .join('') + (closed ? 'Z' : '')
  )
}
