import { findPath, type CanStep, type Point } from './world'

const TILES_PER_SECOND = 3.4

/** Anyone who walks around. Knows nothing about drawing: the scene calls tick() every frame and reads `position`. */
export class Walker {
  position: Point
  /** Screen direction: 1 faces right, -1 left. */
  facing: 1 | -1 = 1
  private path: Point[] = []
  private canStep: CanStep = () => true
  private arrived: (() => void) | null = null

  constructor(start: Point) {
    this.position = { ...start }
  }

  /** Call when anything to walk around has changed. A walk already under way finds a new route. */
  setWorld(canStep: CanStep) {
    this.canStep = canStep
    const goal = this.path.at(-1)
    const path = goal && this.route(goal)
    // An empty route means they're on the goal's tile already. They still have to finish the last step to arrive.
    if (path) this.path = path.length > 0 ? path : [goal]
  }

  /** The tile they're on. */
  get tile(): Point {
    return { x: Math.round(this.position.x), y: Math.round(this.position.y) }
  }

  get walking(): boolean {
    return this.path.length > 0
  }

  /** Walk somewhere, replacing any walk under way. Returns false, changing nothing, if there's no way there. */
  walkTo(goal: Point, arrived: (() => void) | null = null): boolean {
    const path = this.route(goal)
    if (!path) return false
    this.path = path
    this.arrived = arrived
    if (path.length === 0) this.arrive() // already there
    return true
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

  private arrive() {
    const { arrived } = this
    this.arrived = null
    arrived?.()
  }
}
