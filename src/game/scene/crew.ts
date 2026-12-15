import { paintingNow, type JobId } from '../logic/staff'
import type { GameSave } from '../logic/types'
import { Walker } from '../logic/walker'
import { buildings, DOOR, NOTE_SPOTS, reachable, shopRect, type CanStep, type Point, type Rect } from '../logic/world'

/** How employees move about in the scene. Purely for show: their work is done by logic/staff.ts. */

interface Member {
  walker: Walker
  /** Time, on the animation clock, until which they stand still. */
  restUntil: number
  claim: string | null
}

/** The area each job keeps to. */
function homeOf(save: GameSave, job: JobId): Rect {
  if (job === 'runner') return { x0: 10, y0: 6, x1: 13, y1: 10 }
  if (job === 'folder') return shopRect(save.upgrades)
  if (job === 'maker') return { x0: 12, y0: 1, x1: 16, y1: 3 }
  if (job === 'pilot') return { x0: 10, y0: 1, x1: 12, y1: 5 }
  const painting = paintingNow(save)
  if (painting === 'second-counter') return { x0: 12, y0: 6, x1: 15, y1: 8 }
  const door = buildings(save.upgrades).find((b) => b.id === painting)?.door.outside
  return door ? { x0: door.x - 1, y0: door.y, x1: door.x + 2, y1: door.y + 2 } : { x0: 23, y0: 7, x1: 26, y1: 9 }
}

function randomTile(home: Rect, canStep: CanStep): Point {
  const canReach = reachable(DOOR.inside, canStep)
  const tiles: Point[] = []
  for (let x = home.x0; x < home.x1; x++) for (let y = home.y0; y < home.y1; y++) if (canReach({ x, y })) tiles.push({ x, y })
  return tiles[Math.floor(Math.random() * tiles.length)] ?? DOOR.outside
}

export class Crew {
  private members = new Map<JobId, Member>()
  private readonly on: { pickUp: (noteId: string) => void; drop: () => void; newClaim: () => void }

  constructor(on: { pickUp: (noteId: string) => void; drop: () => void; newClaim: () => void }) {
    this.on = on
  }

  get(job: JobId): Walker | undefined {
    return this.members.get(job)?.walker
  }

  setWorld(canStep: CanStep) {
    for (const { walker } of this.members.values()) walker.setWorld(canStep)
  }

  tick(save: GameSave, canStep: CanStep, seconds: number, now: number) {
    for (const { job, on, claim } of save.employees) {
      if (!on) {
        if (this.members.delete(job) && job === 'runner') this.on.newClaim()
        continue
      }
      let member = this.members.get(job)
      if (!member) {
        member = { walker: new Walker(randomTile(homeOf(save, job), canStep)), restUntil: now + 1000, claim: null }
        member.walker.setWorld(canStep)
        this.members.set(job, member)
      }
      const { walker } = member
      walker.tick(seconds)
      if (claim !== member.claim) {
        member.claim = claim
        this.on.newClaim()
        this.fetch(member, save, claim)
      }
      if (walker.walking) member.restUntil = now + 4000 + Math.random() * 8000
      else if (now > member.restUntil) walker.walkTo(randomTile(homeOf(save, job), canStep))
    }
  }

  private fetch(member: Member, save: GameSave, claim: string | null) {
    const note = save.worldNotes.find((n) => n.id === claim)
    if (!note || note.spot < 0) return
    const { walker } = member
    walker.walkTo(NOTE_SPOTS[note.spot]!, () => {
      this.on.pickUp(note.id)
      walker.walkTo(DOOR.inside, () => {
        this.on.drop()
        member.restUntil = 0 // don't block the doorway
      })
    })
  }
}
