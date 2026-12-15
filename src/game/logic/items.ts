import { isColor, PAPER } from './catalog'
import { inSeason } from './events'
import { heroName } from './hero'
import type { GameSave, Item, ShopLook, Spot } from './types'
import {
  buildings,
  DOOR,
  DOORSTEPS,
  FOLD_SPOTS,
  holds,
  LOTS,
  makeCanStep,
  NOTE_SPOTS,
  overlaps,
  reachable,
  shopRect,
  SIDE_STREET_X,
  STREET_Y,
  type Rect,
} from './world'

/** Things the player buys and places by hand, and the rules for where they may go. */

export type ItemGroup = 'furniture' | 'rugs' | 'walls' | 'garden' | 'pets' | 'pet-things' | 'event'

export const GROUP_NAMES: Record<ItemGroup, string> = {
  furniture: 'Furniture',
  rugs: 'Rugs',
  walls: 'On the wall',
  garden: 'Garden',
  pets: 'Pets',
  'pet-things': 'Pet things',
  event: 'This season',
}

interface ItemInfo {
  name: string
  group: ItemGroup
  coins: number
  /** Size in tiles. Things on a wall have no depth. */
  w: number
  d: number
  color: string
  /** Lies flat: can be walked over and go under other things. */
  flat?: boolean
}

const item = (name: string, group: ItemGroup, coins: number, w: number, d: number, color: string, flat?: boolean): ItemInfo => ({
  name, group, coins, w, d, color, flat,
})

/** Colors are the defaults; everything can be recolored for free. */
export const ITEMS = {
  // Furniture
  counter: item('Counter', 'furniture', 35, 2, 1, '#c99a6c'),
  till: item('Cash desk', 'furniture', 40, 1, 1, '#5b9a9a'),
  table: item('Small table', 'furniture', 18, 1, 1, '#c99a6c'),
  'long-table': item('Long table', 'furniture', 32, 2, 1, '#8a6040'),
  chair: item('Chair', 'furniture', 10, 1, 1, '#c99a6c'),
  stool: item('Stool', 'furniture', 8, 1, 1, '#c8674f'),
  armchair: item('Armchair', 'furniture', 28, 1, 1, '#8a6a9c'),
  sofa: item('Sofa', 'furniture', 50, 2, 1, '#4f7393'),
  bookshelf: item('Bookshelf', 'furniture', 45, 2, 1, '#8a6040'),
  'paper-rack': item('Paper rack', 'furniture', 36, 1, 1, '#c99a6c'),
  desk: item('Writing desk', 'furniture', 38, 2, 1, '#8a6040'),
  cabinet: item('Cabinet', 'furniture', 26, 1, 1, '#5f8a6b'),
  crate: item('Crate', 'furniture', 8, 1, 1, '#c99a6c'),
  'paper-stack': item('Stack of paper', 'furniture', 6, 1, 1, PAPER),
  'floor-lamp': item('Floor lamp', 'furniture', 24, 1, 1, '#f2d05c'),
  plant: item('Big plant', 'furniture', 18, 1, 1, '#c8674f'),
  globe: item('Globe', 'furniture', 38, 1, 1, '#c6dbe8'),
  stove: item('Stove', 'furniture', 65, 1, 1, '#55504a'),
  clock: item('Grandfather clock', 'furniture', 85, 1, 1, '#8a6040'),
  piano: item('Piano', 'furniture', 150, 2, 1, '#55504a'),
  // Rugs
  doormat: item('Doormat', 'rugs', 8, 1, 1, '#c99a6c', true),
  runner: item('Runner', 'rugs', 20, 2, 1, '#c8674f', true),
  'round-rug': item('Round rug', 'rugs', 30, 2, 2, '#5b9a9a', true),
  'big-rug': item('Big rug', 'rugs', 48, 3, 2, '#8a6a9c', true),
  // On the wall
  poster: item('Poster', 'walls', 10, 1, 0, '#e9a15f'),
  'framed-plane': item('Framed plane', 'walls', 18, 1, 0, '#c99a6c'),
  'wall-clock': item('Wall clock', 'walls', 22, 1, 0, '#c8674f'),
  lantern: item('Lantern', 'walls', 16, 1, 0, '#f2d05c'),
  shelf: item('Shelf', 'walls', 20, 2, 0, '#8a6040'),
  window: item('Window', 'walls', 26, 2, 0, '#c6dbe8'),
  pennants: item('Pennants', 'walls', 14, 2, 0, '#c65b78'),
  map: item('Town map', 'walls', 30, 2, 0, '#cfe0c3'),
  // Garden
  'flower-pot': item('Flower pot', 'garden', 15, 1, 1, '#c8674f'),
  bush: item('Bush', 'garden', 8, 1, 1, '#5f8a6b'),
  hedge: item('Hedge', 'garden', 8, 1, 1, '#5f8a6b'),
  fence: item('Fence', 'garden', 5, 1, 1, PAPER),
  tree: item('Tree', 'garden', 28, 1, 1, '#5f8a6b'),
  'flower-bed': item('Flower bed', 'garden', 22, 2, 1, '#c65b78'),
  'stepping-stone': item('Stepping stone', 'garden', 3, 1, 1, PAPER, true),
  bench: item('Bench', 'garden', 35, 2, 1, '#c99a6c'),
  'street-lamp': item('Street lamp', 'garden', 55, 1, 1, '#f2d05c'),
  mailbox: item('Mailbox', 'garden', 30, 1, 1, '#c8674f'),
  signpost: item('Signpost', 'garden', 16, 1, 1, '#c99a6c'),
  birdbath: item('Birdbath', 'garden', 38, 1, 1, '#c6dbe8'),
  'picnic-table': item('Picnic table', 'garden', 55, 2, 2, '#c99a6c'),
  pond: item('Pond', 'garden', 110, 3, 2, '#c6dbe8'),
  fountain: item('Fountain', 'garden', 190, 2, 2, '#c6dbe8'),
  'crane-statue': item('Paper crane statue', 'garden', 250, 1, 1, PAPER),
  // Pet shop
  duck: item('Duck', 'pets', 45, 1, 1, '#f2d05c'),
  rabbit: item('Rabbit', 'pets', 55, 1, 1, PAPER),
  cat: item('Cat', 'pets', 75, 1, 1, '#e9a15f'),
  dog: item('Dog', 'pets', 95, 1, 1, '#c99a6c'),
  tortoise: item('Tortoise', 'pets', 115, 1, 1, '#5f8a6b'),
  parrot: item('Parrot', 'pets', 150, 1, 1, '#5f8a6b'),
  ball: item('Ball', 'pet-things', 12, 1, 1, '#c8674f', true),
  bowl: item('Food bowl', 'pet-things', 18, 1, 1, '#4f7393', true),
  cushion: item('Cushion', 'pet-things', 30, 1, 1, '#cdb9e0', true),
  kennel: item('Kennel', 'pet-things', 65, 1, 1, '#c99a6c'),
  // Seasonal: sold only during their event (events.ts)
  'paper-tree': item('Paper fir tree', 'event', 60, 1, 1, '#5f8a6b'),
  snowman: item('Paper snowman', 'event', 45, 1, 1, PAPER),
  kite: item('Kite on a post', 'event', 50, 1, 1, '#c65b78'),
  tulips: item('Paper tulips', 'event', 35, 1, 1, '#f2d05c'),
  'beach-umbrella': item('Beach umbrella', 'event', 55, 1, 1, '#4f7393'),
  sandcastle: item('Sandcastle', 'event', 40, 1, 1, '#f3d9b1'),
  pumpkins: item('Pumpkins', 'event', 40, 1, 1, '#e9a15f'),
  'leaf-pile': item('Leaf pile', 'event', 25, 1, 1, '#c8674f', true),
} satisfies Record<string, ItemInfo>

export type ItemKind = keyof typeof ITEMS
export const ITEM_KINDS = Object.keys(ITEMS) as ItemKind[]
export const itemInfo = (kind: ItemKind): ItemInfo => ITEMS[kind]
export const MAX_ITEMS = 200

export type WallpaperId = 'plain-wall' | 'stripes' | 'dots' | 'checks' | 'leaves' | 'bricks' | 'panels' | 'stars'
export type FloorId = 'bare-floor' | 'planks' | 'checkerboard' | 'tiles' | 'stone' | 'herringbone'

export const WALLPAPERS: { id: WallpaperId; name: string; coins: number }[] = [
  { id: 'plain-wall', name: 'Plain', coins: 0 },
  { id: 'stripes', name: 'Stripes', coins: 25 },
  { id: 'dots', name: 'Dots', coins: 25 },
  { id: 'checks', name: 'Checks', coins: 30 },
  { id: 'panels', name: 'Wood panels', coins: 35 },
  { id: 'leaves', name: 'Leaves', coins: 40 },
  { id: 'bricks', name: 'Bricks', coins: 40 },
  { id: 'stars', name: 'Stars', coins: 45 },
]
export const FLOORS: { id: FloorId; name: string; coins: number }[] = [
  { id: 'bare-floor', name: 'Bare', coins: 0 },
  { id: 'planks', name: 'Planks', coins: 30 },
  { id: 'tiles', name: 'Tiles', coins: 35 },
  { id: 'checkerboard', name: 'Checkerboard', coins: 40 },
  { id: 'stone', name: 'Flagstones', coins: 45 },
  { id: 'herringbone', name: 'Herringbone', coins: 55 },
]

// ---------- Placing ----------

/** The tiles a thing on the floor covers. */
export function coverage({ kind, turned }: Pick<Item, 'kind' | 'turned'>, at: { x: number; y: number }): Rect {
  const { w, d } = itemInfo(kind)
  return { x0: at.x, y0: at.y, x1: at.x + (turned ? d : w), y1: at.y + (turned ? w : d) }
}

/** Everything placed that Milo has to walk around. */
export const solidRects = (items: Item[]): Rect[] =>
  items.flatMap((i) => (i.at?.on === 'floor' && !itemInfo(i.kind).flat ? [coverage(i, i.at)] : []))

/** Why an item can't go somewhere, or null if it can. */
export function whyNot(save: GameSave, moving: Pick<Item, 'id' | 'kind' | 'turned'>, at: Spot): string | null {
  const info = itemInfo(moving.kind)
  const others = save.items.filter((i) => i.id !== moving.id && i.at)
  const shop = shopRect(save.upgrades)

  if (info.group === 'walls') {
    if (at.on === 'floor') return 'This hangs on a wall.'
    const [from, to] = at.on === 'left' ? [shop.y0, shop.y1] : [shop.x0, shop.x1]
    if (at.n < from || at.n + info.w > to) return "It doesn't fit on this wall."
    const clash = others.some((i) => i.at!.on === at.on && 'n' in i.at! && i.at.n < at.n + info.w && at.n < i.at.n + itemInfo(i.kind).w)
    return clash ? 'Something hangs there already.' : null
  }
  if (at.on !== 'floor') return 'This stands on the floor.'

  const area = coverage(moving, at)
  const indoors = holds(shop, at)
  if (indoors) {
    if (area.x1 > shop.x1 || area.y1 > shop.y1) return "It doesn't fit inside."
  } else {
    if (area.x0 < 0 || area.y0 < 0 || area.x1 > SIDE_STREET_X || area.y1 > STREET_Y) return 'Keep it on your own land.'
    if (LOTS.some((lot) => overlaps(lot, area))) return 'This ground is kept free for buildings.'
  }

  const sameLayer = others.filter((i) => Boolean(itemInfo(i.kind).flat) === Boolean(info.flat))
  if (sameLayer.some((i) => i.at?.on === 'floor' && overlaps(coverage(i, i.at), area))) return 'Something is there already.'
  if (info.flat) return null

  if (buildings(save.upgrades).some((b) => b.fixtures.some((f) => overlaps(f, area)))) return 'Something is there already.'
  if ([DOOR.inside, ...DOORSTEPS].some((p) => holds(area, p))) return 'Keep the doorway clear.'
  if (NOTE_SPOTS.some((p) => holds(area, p))) return 'Sticky notes land here.'
  // Milo must still be able to reach every note and every door.
  const canReach = reachable(DOOR.inside, makeCanStep(save.upgrades, [...solidRects(others), area]))
  const places = [...NOTE_SPOTS, ...buildings(save.upgrades).map((b) => b.door.inside)]
  return places.every(canReach) && FOLD_SPOTS.some(canReach) ? null : `${heroName(save)} couldn't get past.`
}

/** A legal spot for something new: indoors for furniture, by the shop for the rest. */
function freeSpot(save: GameSave, moving: Pick<Item, 'id' | 'kind' | 'turned'>): Spot | null {
  const shop = shopRect(save.upgrades)
  const { group } = itemInfo(moving.kind)
  const spots: Spot[] = []
  if (group === 'walls') {
    for (let n = shop.x0; n < shop.x1; n++) spots.push({ on: 'right', n })
    for (let n = shop.y0; n < shop.y1; n++) spots.push({ on: 'left', n })
  } else {
    const inside: Spot[] = []
    for (let x = shop.x0; x < shop.x1; x++) for (let y = shop.y0; y < shop.y1; y++) inside.push({ on: 'floor', x, y })
    const outside: Spot[] = []
    for (let y = 10; y < STREET_Y; y++) for (let x = 4; x < 16; x++) outside.push({ on: 'floor', x, y })
    spots.push(...(group === 'furniture' || group === 'rugs' ? inside : outside))
  }
  return spots.find((at) => whyNot(save, moving, at) === null) ?? null
}

// ---------- Moves. As in rules.ts, a refused move returns the same save. ----------

const canDecorate = (save: GameSave) => save.upgrades.includes('open-sign')
/** There's only one of each pet. */
export const soldOut = (save: GameSave, kind: ItemKind) =>
  itemInfo(kind).group === 'pets' && save.items.some((i) => i.kind === kind)

/** `today` decides whether a seasonal item is on sale. */
export function buyItem(save: GameSave, kind: ItemKind, id: string, today: string): GameSave {
  const { coins, color } = itemInfo(kind)
  if (!inSeason(kind, today) || !canDecorate(save) || save.coins < coins || soldOut(save, kind) || save.items.length >= MAX_ITEMS) return save
  const fresh: Item = { id, kind, color, turned: false, at: null }
  return { ...save, coins: save.coins - coins, items: [...save.items, { ...fresh, at: freeSpot(save, fresh) }] }
}

const change = (save: GameSave, id: string, edit: Partial<Item>): GameSave => ({
  ...save,
  items: save.items.map((i) => (i.id === id ? { ...i, ...edit } : i)),
})

export function placeItem(save: GameSave, id: string, at: Spot): GameSave {
  const moving = save.items.find((i) => i.id === id)
  return moving && whyNot(save, moving, at) === null ? change(save, id, { at }) : save
}

export function turnItem(save: GameSave, id: string): GameSave {
  const moving = save.items.find((i) => i.id === id)
  if (!moving) return save
  const turned = { ...moving, turned: !moving.turned }
  if (itemInfo(moving.kind).group === 'walls' || (turned.at && whyNot(save, turned, turned.at))) return save
  return change(save, id, { turned: turned.turned })
}

export const colorItem = (save: GameSave, id: string, color: string) => (isColor(color) ? change(save, id, { color }) : save)
export const packItem = (save: GameSave, id: string) => change(save, id, { at: null })

/** Puts a packed item back at the first free spot. */
export function unpackItem(save: GameSave, id: string): GameSave {
  const packed = save.items.find((i) => i.id === id && !i.at)
  const at = packed && freeSpot(save, packed)
  return at ? change(save, id, { at }) : save
}

/** Moves an item one step, or as many as it takes to get past something in the way. */
export function nudgeItem(save: GameSave, id: string, dx: number, dy: number): GameSave {
  const moving = save.items.find((i) => i.id === id)
  if (!moving?.at) return save
  for (let k = 1; k <= 8; k++) {
    const at: Spot =
      moving.at.on === 'floor'
        ? { on: 'floor', x: moving.at.x + dx * k, y: moving.at.y + dy * k }
        : // On the left wall, right on screen is toward the back.
          { on: moving.at.on, n: moving.at.n + (moving.at.on === 'left' ? -1 : 1) * (dx || -dy) * k }
    if (whyNot(save, moving, at) === null) return change(save, id, { at })
  }
  return save
}

export const ownsStyle = (save: GameSave, id: WallpaperId | FloorId) =>
  id === 'plain-wall' || id === 'bare-floor' || save.styles.includes(id)

/** Buys a wallpaper or floor and puts it up. If it's already owned, just puts it up. */
export function chooseStyle(save: GameSave, id: WallpaperId | FloorId): GameSave {
  const wallpaper = WALLPAPERS.find((w) => w.id === id)
  const floor = FLOORS.find((f) => f.id === id)
  const cost = ownsStyle(save, id) ? 0 : (wallpaper ?? floor)!.coins
  if (!canDecorate(save) || save.coins < cost) return save
  const look = wallpaper
    ? { ...save.look, wallpaper: { ...save.look.wallpaper, style: wallpaper.id } }
    : { ...save.look, floor: { ...save.look.floor, style: floor!.id } }
  return { ...save, coins: save.coins - cost, look, styles: cost > 0 ? [...save.styles, id] : save.styles }
}

export type Paintable = 'wallpaper' | 'floor' | 'walls' | 'roof' | 'door' | 'awning'

/** Inside colors are free from the start. The outside needs the Paint Shop. */
export const canPaint = (save: GameSave, part: Paintable) =>
  part === 'wallpaper' || part === 'floor' ? canDecorate(save) : save.upgrades.includes('paint-shop')

export function paintShop(save: GameSave, part: Paintable, color: string): GameSave {
  if (!isColor(color) || !canPaint(save, part)) return save
  const look: ShopLook =
    part === 'wallpaper' || part === 'floor'
      ? { ...save.look, [part]: { ...save.look[part], color } }
      : { ...save.look, [part]: color }
  return { ...save, look }
}

export const MAX_SHOP_NAME = 18
export const nameShop = (save: GameSave, name: string): GameSave => ({
  ...save,
  look: { ...save.look, name: name.slice(0, MAX_SHOP_NAME) },
})
