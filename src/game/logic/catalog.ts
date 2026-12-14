/**
 * Everything the game sells and every number that balances it. Change prices here, then update
 * docs/GAME_DESIGN.md.
 *
 * Notes come only from finished tasks, so anything that earns coins must cost notes. That's why planes
 * are kept but every parcel they carry uses up a note.
 */

export const COINS_PER_NOTE = 5
/** Paid once per day, for finishing everything planned for that day. */
export const ALL_DONE_BONUS = 10
/** Most notes Milo can hold at once, so a big pile takes several trips. */
export const CARRY_LIMIT = 5

// ---------- Planes ----------

export const NOTES_PER_PLANE = 3
/** Planes that fit in the shop before any hangar is built. */
export const SHOP_SPACES = 2
export const HANGAR_SPACES = 4

export type PartId = 'hold' | 'frame' | 'wings' | 'wax'

/** `levels[n]` is what a plane can do with that part at level n. Every plane starts at level 0. */
export const PARTS: Record<PartId, { name: string; blurb: string; levels: number[] }> = {
  hold: { name: 'Cargo hold', blurb: 'parcels', levels: [1, 2, 3, 4] },
  frame: { name: 'Frame', blurb: 'kg lifted', levels: [2, 4, 6, 9] },
  wings: { name: 'Wings', blurb: 'km range', levels: [2, 3, 4, 6] },
  wax: { name: 'Wax coat', blurb: '% flying time', levels: [100, 80, 65, 50] },
}
export const PART_IDS = Object.keys(PARTS) as PartId[]

/** Price to reach level 1, 2 and 3. */
export const PART_PRICES = [
  { coins: 20, notes: 1 },
  { coins: 45, notes: 2 },
  { coins: 90, notes: 3 },
]

/** One for each space there can ever be. */
export const PLANE_NAMES = [
  'Sparrow', 'Finch', 'Swift', 'Wren', 'Robin', 'Lark', 'Martin',
  'Heron', 'Kestrel', 'Plover', 'Tern', 'Puffin', 'Osprey', 'Albatross',
]

// ---------- Deliveries ----------

/** Flying time for a plane without a wax coat. */
export const MINUTES_PER_KM = 2

export interface Destination {
  id: string
  name: string
  km: number
  /** Weight of one parcel. */
  kg: number
  /** Per parcel. */
  coins: number
  reputation: number
}

export const DESTINATIONS: Destination[] = [
  { id: 'park', name: 'The park', km: 1, kg: 1, coins: 8, reputation: 1 },
  { id: 'library', name: 'The library', km: 2, kg: 2, coins: 10, reputation: 1 },
  { id: 'harbor', name: 'The harbor', km: 3, kg: 2, coins: 13, reputation: 2 },
  { id: 'observatory', name: 'The observatory', km: 4, kg: 3, coins: 17, reputation: 2 },
  { id: 'island', name: 'Lighthouse island', km: 6, kg: 3, coins: 22, reputation: 3 },
]

/** A job with a fixed size, paid when the last parcel arrives. Orders never expire. */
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

// ---------- Things to build ----------

export type UpgradeId =
  | 'open-sign' | 'plane-workshop' | 'second-counter' | 'paint-shop' | 'factory-floor'
  | 'hangar' | 'hangar-2' | 'hangar-3'
  | 'flower-pot' | 'bench' | 'street-lamp' | 'awning'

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
  { id: 'open-sign', name: 'OPEN sign', blurb: 'Customers can find you. Unlocks planes and deliveries.', coins: 15, notes: 0 },
  { id: 'plane-workshop', name: 'Plane Workshop', blurb: 'Upgrade your planes to carry more and fly farther.', coins: 40, notes: 2, needs: 'open-sign' },
  { id: 'second-counter', name: 'Second Counter', blurb: 'Room to take on a really big order.', coins: 90, notes: 4, needs: 'plane-workshop' },
  { id: 'paint-shop', name: 'Paint Shop', blurb: 'Paint the shop any color you like.', coins: 160, notes: 6, needs: 'second-counter' },
  { id: 'factory-floor', name: 'Factory Floor', blurb: 'The empty building across the road. Opens endless mode.', coins: 400, notes: 15, needs: 'paint-shop' },
  // Room for planes
  { id: 'hangar', name: 'Hangar', blurb: `Keeps ${HANGAR_SPACES} more planes. Brings in big-ticket customers.`, coins: 60, notes: 3, needs: 'plane-workshop' },
  { id: 'hangar-2', name: 'Second hangar', blurb: `Keeps ${HANGAR_SPACES} more planes.`, coins: 120, notes: 5, needs: 'hangar' },
  { id: 'hangar-3', name: 'Third hangar', blurb: `Keeps ${HANGAR_SPACES} more planes.`, coins: 200, notes: 8, needs: 'hangar-2' },
  // Decorations
  { id: 'flower-pot', name: 'Flower pot', blurb: 'A little color by the door.', coins: 12, notes: 0, needs: 'open-sign' },
  { id: 'bench', name: 'Bench', blurb: 'Somewhere to read the mail.', coins: 25, notes: 1, needs: 'open-sign' },
  { id: 'street-lamp', name: 'Street lamp', blurb: 'Glows warm yellow.', coins: 40, notes: 1, needs: 'open-sign' },
  { id: 'awning', name: 'Striped awning', blurb: 'Now it looks like a real shop.', coins: 60, notes: 2, needs: 'open-sign' },
]

export const HANGARS: UpgradeId[] = ['hangar', 'hangar-2', 'hangar-3']

/** Paint Shop colors. The first of each goes on when the Paint Shop is bought. */
export const PAINTS = {
  walls: ['#f3d9b1', '#cfe0c3', '#c6dbe8', '#efc9c4', '#faf8f2'],
  roof: ['#c8674f', '#5f8a6b', '#4f7393', '#8a6a9c', '#faf8f2'],
}
export const PAINT_NAMES = {
  walls: ['Cream', 'Sage', 'Sky', 'Rose', 'Plain paper'],
  roof: ['Brick', 'Pine', 'Slate', 'Plum', 'Plain paper'],
}

// ---------- Pet shop ----------

export type PetItemId =
  | 'cat' | 'dog' | 'rabbit' | 'duck' | 'tortoise' | 'parrot'
  | 'ball' | 'bowl' | 'cushion' | 'kennel'

export interface PetItem {
  id: PetItemId
  name: string
  blurb: string
  coins: number
  isPet: boolean
}

/** Just for fun: pets keep Milo company and change nothing else. Open once the shop is. */
export const PET_SHOP: PetItem[] = [
  { id: 'duck', name: 'Duck', blurb: 'Follows nobody. Judges everybody.', coins: 35, isPet: true },
  { id: 'rabbit', name: 'Rabbit', blurb: 'Quiet, and fond of paper.', coins: 45, isPet: true },
  { id: 'cat', name: 'Cat', blurb: 'Will sit on whatever you were reading.', coins: 60, isPet: true },
  { id: 'dog', name: 'Dog', blurb: 'Thinks every customer came to see him.', coins: 75, isPet: true },
  { id: 'tortoise', name: 'Tortoise', blurb: 'Also delivers, eventually.', coins: 90, isPet: true },
  { id: 'parrot', name: 'Parrot', blurb: 'Reads the mail out loud.', coins: 120, isPet: true },
  { id: 'ball', name: 'Ball', blurb: 'Red and bouncy.', coins: 10, isPet: false },
  { id: 'bowl', name: 'Food bowl', blurb: 'Always somehow empty.', coins: 15, isPet: false },
  { id: 'cushion', name: 'Cushion', blurb: 'For the cat, officially.', coins: 25, isPet: false },
  { id: 'kennel', name: 'Kennel', blurb: 'A little house by the big one.', coins: 50, isPet: false },
]
