import type { UpgradeId } from './catalog'

/** A finished task lying in the world, waiting for Milo. */
export interface WorldNote {
  /** The completion key it was paid for. */
  id: string
  title: string
  /** Index into NOTE_COLORS. */
  color: number
  /** Index into NOTE_SPOTS, or -1 while the task spot is full and it waits in the pile. */
  spot: number
}

export interface Delivery {
  id: string
  destination: string
  /** Epoch ms when the plane is back. Nothing ever expires: it waits to be collected. */
  returnsAt: number
}

/** The whole saved game. One row in the database. */
export interface GameSave {
  id: 'save'
  worldNotes: WorldNote[]
  /** Deposited notes, ready to spend. */
  stockpile: number
  coins: number
  reputation: number
  /** Classic Darts ready to fly. */
  planes: number
  deliveries: Delivery[]
  upgrades: UpgradeId[]
  /** Lifetime totals, for milestones later. */
  totals: { deposited: number; recycled: number; folded: number; delivered: number }
}

/** Remembers everything that has paid out, so nothing pays twice. */
export interface Reward {
  /** A completion key, or "day|YYYY-MM-DD" for the all-done bonus. */
  key: string
  at: number
}
