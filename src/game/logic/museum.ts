import { eventOfItem } from './events'
import type { GameSave } from './types'

/** Milestones for the museum wall. Each is recorded with the day it was first seen. */

export interface Milestone {
  id: string
  name: string
  reached: (save: GameSave) => boolean
}

const has = (id: string) => (save: GameSave) => save.upgrades.includes(id as never)
const finished = (id: string) => (save: GameSave) => save.finishedOrders.includes(id)

export const MILESTONES: Milestone[] = [
  { id: 'first-note', name: 'The first sticky note', reached: (s) => s.totals.deposited > 0 },
  { id: 'open-sign', name: 'Open for business', reached: has('open-sign') },
  { id: 'first-plane', name: 'The first plane', reached: (s) => s.totals.folded > 0 },
  { id: 'crane', name: "Juno's crane", reached: finished('crane') },
  { id: 'plane-workshop', name: 'The Plane Workshop', reached: has('plane-workshop') },
  { id: 'second-counter', name: 'A second counter', reached: has('second-counter') },
  { id: 'school', name: "The school's fifty planes", reached: finished('school') },
  { id: 'first-hire', name: 'The first employee', reached: (s) => s.employees.length > 0 },
  { id: 'paint-shop', name: 'The Paint Shop', reached: has('paint-shop') },
  { id: 'hangar', name: 'A hangar', reached: has('hangar') },
  { id: 'big-order', name: 'A big-ticket customer', reached: (s) => s.bigOrders.served > 0 },
  { id: 'factory-floor', name: 'The Paper Factory', reached: has('factory-floor') },
  { id: 'first-line', name: 'The first factory line', reached: (s) => s.lines.length > 0 },
  { id: 'vip', name: 'A VIP delivery', reached: (s) => s.vipServed > 0 },
  { id: 'event-item', name: 'A seasonal treasure', reached: (s) => s.items.some((i) => eventOfItem(i.kind) !== null) },
]

/** Notes the day of every milestone reached since last time. Returns the same save if there's nothing new. */
export function recordMilestones(save: GameSave, day: string): GameSave {
  const fresh = MILESTONES.filter((m) => !save.museum[m.id] && m.reached(save))
  if (fresh.length === 0) return save
  return { ...save, museum: { ...save.museum, ...Object.fromEntries(fresh.map((m) => [m.id, day])) } }
}
