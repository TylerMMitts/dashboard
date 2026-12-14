import { CARRY_LIMIT } from './catalog'
import type { WorldNote } from './types'
import { DOOR, findPath, MILO_START, NOTE_SPOTS, type CanStep, type Point } from './world'

const TILES_PER_SECOND = 3.4

/**
 * Milo's errands: walk to notes, pick them up, carry them into the shop. Knows nothing about drawing;
 * the scene calls tick() every frame and reads `position`. Nothing here is saved. Notes leave the world
 * only when deposited, so closing the app mid-trip loses nothing.
 */
export class Milo {
  position: Point = { ...MILO_START }
  /** Screen direction: 1 faces right, -1 left. */
  facing: 1 | -1 = 1
  carrying: WorldNote[] = []
  private errands: WorldNote[] = []
  private path: Point[] = []
  private readonly on: { pickUp: (note: WorldNote) => void; deposit: (notes: WorldNote[]) => void }
  private canStep: CanStep = () => true

  constructor(on: { pickUp: (note: WorldNote) => void; deposit: (notes: WorldNote[]) => void }) {
    this.on = on
  }

  /** Call when anything he walks around has changed. If he's on his way somewhere, he finds a new route. */
  setWorld(canStep: CanStep) {
    this.canStep = canStep
    const goal = this.path.at(-1)
    if (goal) this.path = this.route(goal) ?? this.path
  }

  /** The tile he's on. */
  get tile(): Point {
    return { x: Math.round(this.position.x), y: Math.round(this.position.y) }
  }

  get walking(): boolean {
    return this.path.length > 0
  }

  get busy(): boolean {
    return this.errands.length > 0 || this.carrying.length > 0
  }

  /** Add a note to this trip. Returns false if his hands would be too full. */
  fetch(note: WorldNote): boolean {
    if (this.errands.length + this.carrying.length >= CARRY_LIMIT) return false
    if (note.spot < 0 || [...this.errands, ...this.carrying].some((n) => n.id === note.id)) return false
    this.errands.push(note)
    // If he's already fetching something, he finishes that first.
    if (this.errands.length === 1) this.headToNextStop()
    return true
  }

  /** A stroll, for fun. Ignored during a trip. */
  strollTo(tile: Point) {
    if (!this.busy) this.path = this.route(tile) ?? this.path
  }

  tick(seconds: number) {
    let distance = seconds * TILES_PER_SECOND
    while (distance > 0 && this.path.length > 0) {
      const target = this.path[0]!
      const dx = target.x - this.position.x
      const dy = target.y - this.position.y
      const left = Math.hypot(dx, dy)
      // Moving along +x or -y goes right on screen.
      if (Math.abs(dx - dy) > 0.01) this.facing = dx - dy > 0 ? 1 : -1
      if (left > distance) {
        this.position = { x: this.position.x + (dx / left) * distance, y: this.position.y + (dy / left) * distance }
        return
      }
      this.position = { ...target }
      this.path.shift()
      distance -= left
      if (this.path.length === 0) this.arrive()
    }
  }

  private route(to: Point): Point[] | null {
    return findPath(this.tile, to, this.canStep)
  }

  private headToNextStop() {
    const next = this.errands[0]
    if (!next && this.carrying.length === 0) return
    const path = this.route(next ? NOTE_SPOTS[next.spot]! : DOOR.inside) ?? []
    this.path = path
    if (path.length === 0) this.arrive() // already there
  }

  private arrive() {
    const note = this.errands.shift()
    if (note) {
      this.carrying.push(note)
      this.on.pickUp(note)
      this.headToNextStop()
    } else if (this.carrying.length > 0) {
      const delivered = this.carrying
      this.carrying = []
      this.on.deposit(delivered)
    }
  }
}
