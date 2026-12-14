import type { ReactNode } from 'react'
import type { Rect } from '../logic/world'

/** Something standing on the ground, and the ground it covers. */
export interface Thing {
  key: string
  rect: Rect
  draw: ReactNode
}

/** Whether `a` must be drawn before `b`. Things side by side on screen don't care. */
function behind(a: Rect, b: Rect): boolean {
  const before = a.x1 <= b.x0 || a.y1 <= b.y0
  const after = b.x1 <= a.x0 || b.y1 <= a.y0
  return before && !after
}

/**
 * Back-to-front drawing order. Sorting by a single depth number fails once things are several tiles
 * wide, so each thing is drawn only after everything behind it.
 */
export function drawingOrder(things: Thing[]): Thing[] {
  const done = new Set<Thing>()
  const order: Thing[] = []
  const visit = (thing: Thing) => {
    if (done.has(thing)) return
    done.add(thing) // marked first, so even an impossible loop of overlaps ends
    for (const other of things) if (other !== thing && behind(other.rect, thing.rect)) visit(other)
    order.push(thing)
  }
  things.forEach(visit)
  return order
}
