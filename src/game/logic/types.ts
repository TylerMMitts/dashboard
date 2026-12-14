import type { PartId, PetItemId, UpgradeId } from './catalog'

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

/** Planes are kept: they come back from every flight. */
export interface Plane {
  id: string
  name: string
  /** Level of each part, from 0. */
  parts: Record<PartId, number>
  /** Kept home for big-ticket customers; everyday deliveries skip it. */
  reserved: boolean
}

export interface Flight {
  id: string
  /** A destination id or an order id. */
  target: string
  planeIds: string[]
  parcels: number
  /** Epoch ms. */
  leftAt: number
  /** Epoch ms when the planes are back. Nothing ever expires: the payment waits to be collected. */
  returnsAt: number
}

/** An order being worked on. Its details are in the catalog. */
export interface Order {
  id: string
  /** Parcels that have arrived. */
  delivered: number
}

export type Act = 1 | 2 | 3 | 4 | 5

/** The whole saved game. One row in the database. */
export interface GameSave {
  id: 'save'
  worldNotes: WorldNote[]
  /** Deposited notes, ready to spend. */
  stockpile: number
  coins: number
  reputation: number
  planes: Plane[]
  flights: Flight[]
  orders: Order[]
  /** Story orders that are finished. */
  finishedOrders: string[]
  /** Big-ticket customers: how many served, and the lifetime parcel count at which the next one comes. */
  bigOrders: { served: number; nextAt: number }
  upgrades: UpgradeId[]
  /** Bought from the pet shop. */
  petItems: PetItemId[]
  /** Indexes into PAINTS, or null before the Paint Shop. */
  paint: { walls: number; roof: number } | null
  story: {
    act: Act
    /** Scenes already shown, for "what's next" and later the journal. */
    seen: string[]
    /** The scene on screen now. Saved, so a reload doesn't lose it. */
    showing: string | null
  }
  /** Lifetime totals. `delivered` counts parcels. */
  totals: { deposited: number; recycled: number; folded: number; delivered: number }
}

/** Remembers everything that has paid out, so nothing pays twice. */
export interface Reward {
  /** A completion key, or "day|YYYY-MM-DD" for the all-done bonus. */
  key: string
  at: number
}
