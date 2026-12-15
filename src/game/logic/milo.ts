import { CARRY_LIMIT } from './catalog'
import type { WorldNote } from './types'
import { Walker } from './walker'
import { DOOR, MILO_START, NOTE_SPOTS, type Point } from './world'

/**
 * Milo's errands: walk to notes, pick them up, carry them into the shop. Nothing here is saved. Notes
 * leave the world only when deposited, so closing the app mid-trip loses nothing.
 */
export class Milo extends Walker {
  carrying: WorldNote[] = []
  private errands: WorldNote[] = []
  private readonly on: { pickUp: (note: WorldNote) => void; deposit: (notes: WorldNote[]) => void }

  constructor(on: { pickUp: (note: WorldNote) => void; deposit: (notes: WorldNote[]) => void }) {
    super(MILO_START)
    this.on = on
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
    if (!this.busy) this.walkTo(tile)
  }

  private headToNextStop() {
    const next = this.errands[0]
    if (!next && this.carrying.length === 0) return
    const finish = () => this.finishStop()
    // The placement rules keep a way open to every note and the door. If one is ever missing, don't get stuck.
    if (!this.walkTo(next ? NOTE_SPOTS[next.spot]! : DOOR.inside, finish)) finish()
  }

  private finishStop() {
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
