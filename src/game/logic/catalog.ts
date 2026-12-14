/**
 * Planes, deliveries and buildings: what's for sale and every number that balances it. Furniture and
 * other things to place are in items.ts. After changing a price, update docs/GAME_DESIGN.md.
 *
 * Notes come only from finished tasks, so anything that earns coins must cost notes. That's why planes
 * are kept but every parcel they carry uses up a note.
 */

export const COINS_PER_NOTE = 5
/** Paid once per day, for finishing everything planned for that day. */
export const ALL_DONE_BONUS = 10
/** Most notes Milo can hold at once, so a big pile takes several trips. */
export const CARRY_LIMIT = 5

/** One palette for walls, furniture and planes, so everything goes together. */
export const PALETTE = [
  ['Plain paper', '#faf8f2'], ['Cream', '#f3d9b1'], ['Butter', '#f2d05c'], ['Apricot', '#e9a15f'],
  ['Brick', '#c8674f'], ['Rose', '#efc9c4'], ['Raspberry', '#c65b78'], ['Plum', '#8a6a9c'],
  ['Lilac', '#cdb9e0'], ['Sky', '#c6dbe8'], ['Slate', '#4f7393'], ['Teal', '#5b9a9a'],
  ['Sage', '#cfe0c3'], ['Pine', '#5f8a6b'], ['Oak', '#c99a6c'], ['Walnut', '#8a6040'], ['Charcoal', '#55504a'],
] as const
export const PAPER = '#faf8f2'
export const isColor = (color: string) => PALETTE.some(([, hex]) => hex === color)

// ---------- Planes ----------

export const NOTES_PER_PLANE = 3
/** Planes that fit outside the shop before any hangar is built. */
export const SHOP_SPACES = 2
export const HANGAR_SPACES = 4

export type PartId = 'capacity' | 'lift' | 'range' | 'speed' | 'fuel' | 'landing'

export interface PartInfo {
  name: string
  about: string
  /** What the plane can do at each level. Every plane starts at level 0. */
  levels: number[]
  /** The part fitted at each level. scene/PlaneDrawing.tsx draws each one. */
  fitted: string[]
  describe: (value: number) => string
}

export const PARTS: Record<PartId, PartInfo> = {
  capacity: {
    name: 'Capacity',
    about: 'How many parcels fit aboard.',
    levels: [1, 2, 3, 4, 5, 6],
    fitted: ['Single pocket', 'Twin pocket', 'Belly box', 'Long hold', 'Double-deck hold', 'Freight hull'],
    describe: (n) => (n === 1 ? '1 parcel' : `${n} parcels`),
  },
  lift: {
    name: 'Lift',
    about: 'How much weight it can carry.',
    levels: [2, 4, 6, 9, 12, 18],
    fitted: ['Plain fold', 'Creased spine', 'Cardboard keel', 'Wing struts', 'Second wing', 'Triple-ply frame'],
    describe: (n) => `${n} kg`,
  },
  range: {
    name: 'Range',
    about: 'How far it can fly.',
    levels: [2, 3, 4, 5, 6, 8],
    fitted: ['Dart wings', 'Glider wings', 'Long wings', 'Winglets', 'Swept wings', 'Albatross wings'],
    describe: (n) => `${n} km`,
  },
  speed: {
    name: 'Speed',
    about: 'How long a flight takes.',
    levels: [100, 80, 65, 50, 40, 30],
    fitted: ['Blunt nose', 'Waxed nose', 'Needle nose', 'Tail fin', 'Twin fins', 'Jet folds'],
    describe: (n) => `${n}% flying time`,
  },
  fuel: {
    name: 'Fuel efficiency',
    about: 'How much fuel each parcel burns.',
    levels: [100, 80, 60, 45, 30, 20],
    fitted: ['Candle burner', 'Rubber band', 'Wind-up key', 'Propeller', 'Big propeller', 'Sun panel'],
    describe: (n) => `${n}% fuel`,
  },
  landing: {
    name: 'Gentle landing',
    about: 'Parcels arrive tidy, so customers tip.',
    levels: [0, 5, 10, 15, 20, 25],
    fitted: ['Belly skid', 'Paper clip skids', 'Button wheels', 'Big wheels', 'Sprung wheels', 'Floats'],
    describe: (n) => (n === 0 ? 'No tips' : `${n}% tips`),
  },
}
export const PART_IDS = Object.keys(PARTS) as PartId[]

/** Price to reach level 1, 2, 3, 4 and 5 of any part. */
export const PART_PRICES = [
  { coins: 20, notes: 1 },
  { coins: 40, notes: 1 },
  { coins: 70, notes: 2 },
  { coins: 110, notes: 3 },
  { coins: 170, notes: 4 },
]

export const PLANE_MARKS = ['None', 'Stripe', 'Star', 'Heart', 'Dots', 'Leaf', 'Bolt'] as const
export type PlaneMark = (typeof PLANE_MARKS)[number]

/** One for each space there can ever be. */
export const PLANE_NAMES = [
  'Sparrow', 'Finch', 'Swift', 'Wren', 'Robin', 'Lark', 'Martin',
  'Heron', 'Kestrel', 'Plover', 'Tern', 'Puffin', 'Osprey', 'Albatross',
]
export const MAX_NAME = 16

// ---------- Deliveries ----------

/** Flying time for a plane without speed upgrades. */
export const MINUTES_PER_KM = 2
/** Coins of fuel per parcel per km without efficiency upgrades. Taken out of the payment, never out of pocket. */
export const FUEL_PER_KM = 2

export interface Destination {
  id: string
  name: string
  km: number
  /** Weight of one parcel. */
  kg: number
  /** Per parcel, before tips and fuel. */
  coins: number
  reputation: number
}

export const DESTINATIONS: Destination[] = [
  { id: 'park', name: 'The park', km: 1, kg: 1, coins: 10, reputation: 1 },
  { id: 'library', name: 'The library', km: 2, kg: 2, coins: 14, reputation: 1 },
  { id: 'harbor', name: 'The harbor', km: 3, kg: 2, coins: 19, reputation: 2 },
  { id: 'observatory', name: 'The observatory', km: 4, kg: 3, coins: 25, reputation: 2 },
  { id: 'vineyard', name: 'The vineyard', km: 5, kg: 2, coins: 29, reputation: 3 },
  { id: 'island', name: 'Lighthouse island', km: 6, kg: 3, coins: 34, reputation: 3 },
  { id: 'mountain', name: 'The mountain post', km: 8, kg: 4, coins: 44, reputation: 4 },
]

/** A job with a fixed size, paid when the last parcel arrives. The customer covers the fuel. Orders never expire. */
export interface OrderInfo {
  id: string
  customer: string
  wants: string
  parcels: number
  kg: number
  km: number
  coins: number
  reputation: number
  /** Everything must leave in one go, so enough planes have to be home at the same time. */
  allAtOnce?: boolean
  /** The customer brings the parcel, so it costs no notes. */
  ownParcels?: boolean
}

/** Orders that belong to the story. */
export const STORY_ORDERS: OrderInfo[] = [
  {
    id: 'crane',
    customer: 'Juno',
    wants: 'One paper crane, flown to Gran',
    parcels: 1, kg: 1, km: 1, coins: 15, reputation: 2,
    ownParcels: true,
  },
  {
    id: 'school',
    customer: 'Hill Street School',
    wants: '50 little planes for the charity fair, packed 5 to a parcel',
    parcels: 10, kg: 1, km: 2, coins: 60, reputation: 15,
  },
]

/** Big-ticket customers. They start coming once there's a hangar, one at a time, in this order, then around again. */
export const BIG_ORDERS: OrderInfo[] = [
  { id: 'mayor', customer: 'The mayor', wants: 'Invitations for the whole town hall', parcels: 4, kg: 1, km: 2, coins: 60, reputation: 5, allAtOnce: true },
  { id: 'bakery', customer: 'The Old Mill Bakery', wants: 'Recipe books for every baker', parcels: 5, kg: 2, km: 3, coins: 95, reputation: 6, allAtOnce: true },
  { id: 'circus', customer: 'The traveling circus', wants: 'Posters, as many as you can carry', parcels: 8, kg: 1, km: 4, coins: 170, reputation: 8, allAtOnce: true },
  { id: 'museum', customer: 'The city museum', wants: 'Heavy catalogs, handle with care', parcels: 6, kg: 3, km: 4, coins: 160, reputation: 9, allAtOnce: true },
  { id: 'lighthouse', customer: 'The lighthouse keepers', wants: "A winter's worth of reading", parcels: 8, kg: 2, km: 6, coins: 240, reputation: 12, allAtOnce: true },
]
/** Parcels to deliver between one big-ticket customer and the next. */
export const PARCELS_BETWEEN_BIG_ORDERS = 5

// ---------- Buildings ----------

export type UpgradeId =
  | 'open-sign' | 'plane-workshop' | 'second-counter' | 'paint-shop' | 'factory-floor'
  | 'hangar' | 'hangar-2' | 'hangar-3'
  | 'wider-shop' | 'deeper-shop' | 'awning'

export interface Upgrade {
  id: UpgradeId
  name: string
  blurb: string
  coins: number
  notes: number
  /** Must be bought first. */
  needs?: UpgradeId
}

export const UPGRADES: Upgrade[] = [
  // Story gates
  { id: 'open-sign', name: 'OPEN sign', blurb: 'Customers can find you. Unlocks planes, deliveries and decorating.', coins: 20, notes: 0 },
  { id: 'plane-workshop', name: 'Plane Workshop', blurb: 'Upgrade your planes, one part at a time.', coins: 55, notes: 3, needs: 'open-sign' },
  { id: 'second-counter', name: 'Second Counter', blurb: 'Room to take on a really big order.', coins: 120, notes: 5, needs: 'plane-workshop' },
  { id: 'paint-shop', name: 'Paint Shop', blurb: 'Paint the outside of the shop any color you like.', coins: 210, notes: 8, needs: 'second-counter' },
  { id: 'factory-floor', name: 'Factory Floor', blurb: 'The empty building across the road. Opens endless mode.', coins: 520, notes: 20, needs: 'paint-shop' },
  // Room for planes
  { id: 'hangar', name: 'Hangar', blurb: `Keeps ${HANGAR_SPACES} more planes. Brings in big-ticket customers.`, coins: 80, notes: 4, needs: 'plane-workshop' },
  { id: 'hangar-2', name: 'Second hangar', blurb: `Keeps ${HANGAR_SPACES} more planes.`, coins: 155, notes: 6, needs: 'hangar' },
  { id: 'hangar-3', name: 'Third hangar', blurb: `Keeps ${HANGAR_SPACES} more planes.`, coins: 260, notes: 10, needs: 'hangar-2' },
  // Room for furniture
  { id: 'wider-shop', name: 'Wider shop', blurb: 'Two more rows of floor to furnish.', coins: 90, notes: 4, needs: 'plane-workshop' },
  { id: 'deeper-shop', name: 'Back room', blurb: 'Knock through the back wall for two more rows.', coins: 160, notes: 6, needs: 'wider-shop' },
  { id: 'awning', name: 'Striped awning', blurb: 'Now it looks like a real shop.', coins: 80, notes: 2, needs: 'open-sign' },
]

export const HANGARS: UpgradeId[] = ['hangar', 'hangar-2', 'hangar-3']
