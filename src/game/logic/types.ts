import type { PartId, PlaneMark, UpgradeId } from './catalog'
import type { FloorId, ItemKind, WallpaperId } from './items'
import type { Colors, JobId, PaintableId, ThemeId } from './staff'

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
  /** Level of each part, from 0. The drawing follows these. */
  parts: Record<PartId, number>
  /** Just for looks. Colors come from PALETTE. */
  paint: { body: string; trim: string; mark: PlaneMark }
  /** Kept home for big-ticket customers; everyday deliveries skip it. */
  reserved: boolean
  /** The factory line that folded it. */
  madeBy?: string
}

export interface Flight {
  id: string
  /** A destination id or an order id. */
  target: string
  planeIds: string[]
  parcels: number
  /** Coins for an everyday delivery after tips and fuel, fixed at take-off. Orders pay when finished instead. */
  pay: number
  /** Epoch ms. */
  leftAt: number
  /** Reputation it earns, when not the destination's usual. */
  rep?: number
  /** A board job: who it's for, and whether they're a VIP. */
  label?: string
  vip?: boolean
  /** Epoch ms when the planes are back. Nothing ever expires: the payment waits to be collected. */
  returnsAt: number
}

/** An order being worked on. Its details are in the catalog. */
export interface Order {
  id: string
  /** Parcels that have arrived. */
  delivered: number
}

/**
 * Where an item is. On the floor: its corner tile nearest the back. On a wall: its first tile along
 * the wall. The left wall runs along y, the right wall along x, as seen from inside.
 */
export type Spot = { on: 'floor'; x: number; y: number } | { on: 'left' | 'right'; n: number }

/** Something the player owns and can place: furniture, decorations, pets. */
export interface Item {
  id: string
  kind: ItemKind
  color: string
  /** Turned to face the other way. Swaps its width and depth. */
  turned: boolean
  /** Null while it's packed away. */
  at: Spot | null
}

/** How the shop looks. Colors come from PALETTE. */
export interface ShopLook {
  name: string
  walls: string
  roof: string
  door: string
  awning: string
  wallpaper: { style: WallpaperId; color: string }
  floor: { style: FloorId; color: string }
}

/** There's one of each job. */
export interface Employee {
  job: JobId
  name: string
  color: string
  /** Switched off means a day off: no work and no wage. */
  on: boolean
  /** The last day they were paid for, "YYYY-MM-DD". */
  paidFor: string | null
  /** Epoch ms when they're ready for the next piece of work. */
  nextAt: number
  /** The note the runner is fetching. */
  claim: string | null
}

export interface StaffSettings {
  /** Notes the staff and machines never touch. */
  keepNotes: number
  /** Coins the machines never spend. Wages are paid regardless. */
  keepCoins: number
  /** Part of incoming notes the folder recycles, from 0 to 1. */
  share: number
  /** How many deposited notes the folder has dealt with. */
  sorted: number
  /** Where the pilot flies: a destination id, or 'best' for the best paying one. */
  destination: string
  /** Whether the pilot flies orders too. */
  orders: boolean
  theme: ThemeId
}

/** Keeps one upgrade track of every plane up to a level. */
export interface Station {
  on: boolean
  target: number
}

/** Keeps planes up to a design, and folds new ones. */
export interface FactoryLine {
  id: string
  on: boolean
  /** The level it builds each track to. */
  design: Record<PartId, number>
  /** Whether it folds new planes into free spaces. */
  fold: boolean
  /** Which planes it upgrades: its own, or every plane. */
  which: 'own' | 'all'
  nextAt: number
}

/** Paint on a building, changing from one pair of colors to another stroke by stroke. */
export interface Coat {
  from: Colors
  to: Colors
  strokes: number
}

export type Act = 1 | 2 | 3 | 4 | 5

/** The whole saved game. One row in the database. */
export interface GameSave {
  id: 'save'
  /** The main character's name. Empty until the player has chosen one. */
  heroName: string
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
  items: Item[]
  look: ShopLook
  /** Wallpapers and floors bought so far. The plain ones are always available. */
  styles: (WallpaperId | FloorId)[]
  employees: Employee[]
  staff: StaffSettings
  stations: Partial<Record<PartId, Station>>
  /** Parcels sent today for each job on the delivery board. */
  board: { day: string; sent: number[] }
  vipServed: number
  /** The day each museum milestone was reached. */
  museum: Record<string, string>
  /** The day each real-life achievement was reached (see letters.ts). */
  achievements: Record<string, string>
  /** Achievements whose letter has been opened. */
  lettersRead: string[]
  /** The achievement whose letter's quote is pinned to the dashboard. */
  pinnedLetter: string | null
  /** The last day the welcome back was shown. */
  welcomed: string
  lines: FactoryLine[]
  /** What the painter has painted so far. */
  coats: Partial<Record<PaintableId, Coat>>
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
