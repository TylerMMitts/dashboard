import 'fake-indexeddb/auto'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { toDay } from '../calendar/dates'
import { blankFields, createItem, deleteItem, setDone } from '../calendar/repo'
import { db } from '../db/db'
import { startGameBridge } from './bridge'
import { ALL_DONE_BONUS, BIG_ORDERS, CARRY_LIMIT, COINS_PER_NOTE, DESTINATIONS, PART_IDS, UPGRADES, type PartId } from './logic/catalog'
import { nameHero } from './logic/hero'
import { buyItem as buyOn, canPaint, chooseStyle, colorItem, ITEM_KINDS, itemInfo, packItem, paintShop, placeItem, solidRects, turnItem, whyNot } from './logic/items'
import { toV4, toV5, type SaveV4 } from './logic/migrate'
import { EVENTS, eventOfItem } from './logic/events'
import { Milo } from './logic/milo'
import { capacity, customizePlane, foldPlane, planTrip, whyNoFold, sendOrder, sendTrip, setReserved, spaces, tripPay, upgradePart } from './logic/planes'
import { buy, collect, deposit, dropNote, newGame, recycle, signOffers } from './logic/rules'
import { closeScene, nextGate, SCENES, storyLock } from './logic/story'
import type { GameSave, WorldNote } from './logic/types'
import { buildings, DOOR, findPath, FOLD_SPOTS, FOLDING_TABLE, makeCanStep, NOTE_SPOTS, RECYCLING_BIN, SALE_SIGNS, shopRect, type Point } from './logic/world'

/** Buys on a day the item is in season. */
const buyItem = (save: GameSave, kind: Parameters<typeof buyOn>[1], id: string) => {
  const event = EVENTS.find((e) => e.id === eventOfItem(kind))
  return buyOn(save, kind, id, `2026-${event?.from ?? '06-01'}`)
}

const withNotes = (count: number) =>
  Array.from({ length: count }, (_, i) => `n${i}`).reduce((save, id) => dropNote(save, id, id), newGame())
const rich = (over: Partial<GameSave> = {}): GameSave => ({ ...newGame(), coins: 100, stockpile: 10, ...over })

describe('rules', () => {
  it('gives every note its own spot, and spots to waiting notes as they free up', () => {
    const save = withNotes(NOTE_SPOTS.length + 2)
    expect(new Set(save.worldNotes.map((n) => n.spot)).size).toBe(NOTE_SPOTS.length + 1) // the extra one is -1
    const after = deposit(save, ['n0', 'n1'])
    expect(after.stockpile).toBe(2)
    expect(after.worldNotes.every((n) => n.spot >= 0)).toBe(true)
  })

  it('never deposits the same note twice', () => {
    const once = deposit(withNotes(1), ['n0'])
    expect(deposit(once, ['n0'])).toBe(once)
  })

  it('recycles only what is in the stockpile', () => {
    const save = rich({ coins: 0, stockpile: 2 })
    expect(recycle(save, 2)).toMatchObject({ stockpile: 0, coins: 2 * COINS_PER_NOTE })
    for (const bad of [0, -1, 3, 0.5]) expect(recycle(save, bad)).toBe(save)
  })

  it('sells each upgrade once, in order, at its price', () => {
    const save = rich()
    expect(buy(save, 'awning')).toBe(save) // needs the OPEN sign
    const open = buy(save, 'open-sign')
    expect(open).toMatchObject({ coins: 80, upgrades: ['open-sign'] })
    expect(buy(open, 'open-sign')).toBe(open)
    expect(buy(open, 'awning')).toMatchObject({ coins: 0, stockpile: 8 })
    const poor = rich({ coins: 14 })
    expect(buy(poor, 'open-sign')).toBe(poor)
  })

})

const LATER = 1e13
const shop = (over: Partial<GameSave> = {}) =>
  rich({ coins: 1000, stockpile: 100, upgrades: ['open-sign', 'plane-workshop'], ...over })
const fleet = (save: GameSave, count: number) =>
  Array.from({ length: count }, (_, i) => `p${i}`).reduce(foldPlane, save)

describe('planes', () => {
  it('cost 3 notes and need a free space', () => {
    const two = fleet(shop(), 3)
    expect(two.planes).toHaveLength(2)
    expect(two.stockpile).toBe(94)
    const more = fleet(shop({ upgrades: ['open-sign', 'plane-workshop', 'hangar'] }), 20)
    expect(more.planes).toHaveLength(spaces(more))
    expect(new Set(more.planes.map((p) => p.name)).size).toBe(6)
    const broke = shop({ stockpile: 2 })
    expect(foldPlane(broke, 'x')).toBe(broke)
  })

  it("are folded at the table in the shop, which says why when it can't", () => {
    expect(whyNoFold(rich())).toContain('OPEN sign')
    expect(whyNoFold(shop({ stockpile: 1 }))).toContain('there is 1')
    expect(whyNoFold(fleet(shop(), 2))).toContain('full')
    expect(whyNoFold(shop())).toBeNull()
    for (const upgrades of [['open-sign'], ['open-sign', 'wider-shop', 'deeper-shop']] as const) {
      const walls = makeCanStep([...upgrades], [])
      expect(walls(FOLD_SPOTS[0]!, { x: FOLDING_TABLE.x0, y: FOLDING_TABLE.y0 })).toBe(false) // solid
      expect(findPath(DOOR.inside, FOLD_SPOTS[0]!, walls)).not.toBeNull()
    }
  })

  it('walk over to the table before folding, and not in the middle of a trip', () => {
    const milo = new Milo({ pickUp: () => {}, deposit: () => {} })
    milo.setWorld(makeCanStep(['open-sign'], []))
    let folded = 0
    expect(milo.goFold(() => folded++)).toBe(true)
    expect(milo.busy).toBe(true)
    expect(milo.goFold(() => folded++)).toBe(false)
    for (let i = 0; i < 100 && folded === 0; i++) milo.tick(0.1)
    expect(folded).toBe(1)
    expect(milo.tile).toEqual(FOLD_SPOTS[0])
    expect(milo.busy).toBe(false)
  })

  it('can be sent one at a time, the plane the player tapped', () => {
    let save = fleet(shop(), 2)
    const [first, second] = save.planes as [GameSave['planes'][0], GameSave['planes'][0]]
    save = upgradePart(save, second.id, 'capacity') // the better plane, which an automatic choice would pick
    save = sendTrip(save, 'park', 'f1', 0, first.id)
    expect(save.flights[0]!.planeIds).toEqual([first.id])
    expect(planTrip(save, DESTINATIONS[0]!, first.id)).toEqual({ problem: 'Out on a flight' })
    save = setReserved(save, second.id, true)
    expect(planTrip(save, DESTINATIONS[0]!, second.id)).toEqual({ problem: 'In reserve for big orders' })
    // Orders take the tapped plane first, when it can carry them.
    const fresh = fleet(shop({ orders: [{ id: 'crane', delivered: 0 }] }), 2)
    const [, other] = fresh.planes as [GameSave['planes'][0], GameSave['planes'][0]]
    expect(sendOrder(fresh, 'crane', 'f', 0, other.id).flights[0]!.planeIds).toEqual([other.id])
  })

  it('come back, use a note per parcel, and pay only once they are back', () => {
    const save = fleet(shop(), 1)
    const flying = sendTrip(save, 'park', 'f1', 0)
    expect(flying.stockpile).toBe(save.stockpile - 1)
    expect(sendTrip(flying, 'park', 'f2', 0)).toBe(flying)
    const park = DESTINATIONS[0]!
    expect(collect(flying, 119_999)).toBe(flying)
    const home = collect(flying, LATER)
    expect(home).toMatchObject({ coins: save.coins + park.coins - 2, reputation: 1, flights: [] })
    expect(home.planes).toHaveLength(1)
    const noNotes = { ...home, stockpile: 0 }
    expect(sendTrip(noNotes, 'park', 'f3', 0)).toBe(noNotes)
  })

  const improve = (save: GameSave, ...parts: PartId[]) => parts.reduce((s, part) => upgradePart(s, 'p0', part), save)

  it('gain one ability per upgrade track', () => {
    const plain = fleet(shop(), 1)
    expect(sendTrip(plain, 'harbor', 'f', 0)).toBe(plain) // out of range
    const ranged = improve(plain, 'range')
    expect(sendTrip(ranged, 'harbor', 'f', 0).flights[0]).toMatchObject({ parcels: 1, returnsAt: 360_000, pay: 13 })
    const roomy = improve(ranged, 'capacity')
    expect(sendTrip(roomy, 'harbor', 'f', 0).flights[0]).toMatchObject({ parcels: 1 }) // lift allows just one
    const strong = improve(roomy, 'lift', 'speed')
    expect(sendTrip(strong, 'harbor', 'f', 0).flights[0]).toMatchObject({ parcels: 2, returnsAt: 288_000, pay: 26 })
  })

  it('earn more with better fuel efficiency and gentler landings', () => {
    const library = DESTINATIONS[1]!
    const pay = (save: GameSave) => tripPay(save.planes[0]!, library, 1)
    const plain = fleet(shop(), 1)
    expect(pay(plain)).toEqual({ tips: 0, fuel: 4, total: 10 })
    expect(pay(improve(plain, 'fuel', 'fuel', 'fuel'))).toEqual({ tips: 0, fuel: 2, total: 12 })
    expect(pay(improve(plain, 'landing', 'landing'))).toEqual({ tips: 1, fuel: 4, total: 11 })
  })

  it('cannot be upgraded past the top, while flying, or without a workshop', () => {
    let save = fleet(shop(), 1)
    for (let i = 0; i < 9; i++) save = improve(save, 'capacity')
    expect(save.planes[0]!.parts.capacity).toBe(5)
    const flying = sendTrip(save, 'park', 'f', 0)
    expect(improve(flying, 'speed')).toBe(flying)
    const noShop = { ...save, upgrades: ['open-sign' as const] }
    expect(improve(noShop, 'speed')).toBe(noShop)
  })

  it('can be painted and renamed, with valid choices only', () => {
    const save = fleet(shop(), 1)
    expect(customizePlane(save, 'p0', { body: '#c6dbe8', mark: 'Star', name: '  Zippy ' }).planes[0]).toMatchObject({
      name: 'Zippy',
      paint: { body: '#c6dbe8', mark: 'Star' },
    })
    expect(customizePlane(save, 'p0', { body: 'url(x)' })).toBe(save)
    expect(customizePlane(save, 'p0', { name: '  ' })).toBe(save)
  })
})

describe('big-ticket customers', () => {
  const withHangar = () => buy(fleet(shop(), 2), 'hangar')

  it('come with the hangar, and need every parcel to leave at once', () => {
    const save = withHangar()
    expect(save.orders).toEqual([{ id: 'mayor', delivered: 0 }])
    expect(sendOrder(save, 'mayor', 'f', 0)).toBe(save) // two small planes carry 2 of 4
    const ready = fleet(save, 4)
    const sent = sendOrder(ready, 'mayor', 'f', 0)
    expect(sent.flights[0]).toMatchObject({ parcels: 4 })
    expect(sent.flights[0]!.planeIds).toHaveLength(4)
    const paid = collect(sent, LATER)
    expect(paid).toMatchObject({ coins: ready.coins + 60, orders: [], bigOrders: { served: 1, nextAt: 9 } })
  })

  it('may use reserved planes, which everyday deliveries leave alone', () => {
    let save = fleet(withHangar(), 2)
    for (const plane of save.planes) save = setReserved(save, plane.id, true)
    expect(sendTrip(save, 'park', 'f', 0)).toBe(save)
    expect(sendOrder(save, 'mayor', 'f', 0).flights).toHaveLength(1)
  })

  it('can all be served by a full set of hangars', () => {
    let save = shop({ coins: 1e5, stockpile: 1e4, upgrades: ['open-sign', 'plane-workshop', 'hangar', 'hangar-2', 'hangar-3'] })
    save = fleet(save, 14)
    for (const plane of save.planes) for (const part of PART_IDS) for (let i = 0; i < 5; i++) save = upgradePart(save, plane.id, part)
    for (const place of DESTINATIONS) expect(capacity(save.planes[0]!, place), place.id).toBeGreaterThan(3)
    for (const order of BIG_ORDERS) {
      const waiting = { ...save, orders: [{ id: order.id, delivered: 0 }] }
      expect(sendOrder(waiting, order.id, 'f', 0).flights, order.id).toHaveLength(1)
    }
  })
})

describe('for-sale signs', () => {
  it('sell every upgrade at exactly one sign, and show only what can be built next', () => {
    for (const u of UPGRADES) expect(SALE_SIGNS.filter((s) => s.upgrades.includes(u.id)), u.id).toHaveLength(1)
    const sign = (id: string) => SALE_SIGNS.find((s) => s.id === id)!
    const fresh = newGame()
    expect(signOffers(fresh, sign('shop'))).toEqual(['open-sign'])
    expect(signOffers(fresh, sign('plane-workshop'))).toEqual([])
    const open = rich({ upgrades: ['open-sign'] })
    expect(signOffers(open, sign('shop'))).toEqual(['awning'])
    expect(signOffers(open, sign('plane-workshop'))).toEqual(['plane-workshop']) // shown, though the story still locks it
  })
})

describe('story', () => {
  /** Plays only what the story needs, and returns how many finished tasks each act took. */
  function playThrough(useDeliveries: boolean) {
    let save = newGame()
    let tasks = 0
    let clock = 0
    const perAct: number[] = []
    const step = (next: GameSave) => {
      const changed = next !== save
      save = next
      if (save.story.showing) save = closeScene(save)
      return changed
    }
    for (let turns = 0; nextGate(save); turns++) {
      if (turns > 5000) throw new Error(`Stuck before ${nextGate(save)}`)
      clock += 3600_000
      step(collect(save, clock))
      const gate = nextGate(save)!
      const price = UPGRADES.find((u) => u.id === gate)!
      const act = save.story.act
      if (step(buy(save, gate))) {
        if (save.story.act !== act) {
          perAct.push(tasks)
          tasks = 0
        }
        continue
      }
      if (save.orders.some((o) => step(sendOrder(save, o.id, `o${turns}`, clock)))) continue
      if (save.upgrades.includes('open-sign') && save.planes.length === 0 && step(foldPlane(save, 'p'))) continue
      const spare = save.stockpile - price.notes
      const working = save.orders.length > 0 || save.planes.length === 0
      if (spare > 0 && save.coins < price.coins && (!working || save.upgrades.length === 0)) {
        if (useDeliveries && save.planes.length > 0) {
          if (step(sendTrip(save, 'library', `t${turns}`, clock))) continue
        } else if (step(recycle(save, 1))) continue
      }
      tasks++
      step(deposit(dropNote(save, `n${turns}`, ''), [`n${turns}`]))
    }
    return { save, perAct }
  }

  it('can be finished with tasks alone, telling every act in order', () => {
    for (const useDeliveries of [false, true]) {
      const { save, perAct } = playThrough(useDeliveries)
      // Quoted in docs/GAME_DESIGN.md. If a price change breaks this, update both.
      expect(perAct).toEqual(useDeliveries ? [14, 17, 33, 72] : [18, 29, 48, 124])
      expect(save.story.act).toBe(5)
      for (const id of ['first-customer', 'crane-delivered', 'rival-arrives', 'school-order', 'school-done', 'rival-closes', 'endless']) {
        expect(save.story.seen).toContain(id)
      }
    }
  })

  it('keeps gates shut until their act has played out', () => {
    expect(storyLock(shop({ upgrades: ['open-sign'] }), 'plane-workshop')).toContain('crane')
    expect(storyLock(shop(), 'paint-shop')).toContain('0 of 10')
    expect(storyLock(shop(), 'factory-floor')).toContain('Festival')
    expect(storyLock(shop(), 'second-counter')).toBeNull()
  })

  it('never talks over a scene, and shows each only once', () => {
    const first = deposit(withNotes(1), ['n0'])
    expect(first.story.showing).toBe('empty-shop')
    const closed = closeScene(first)
    expect(deposit(dropNote(closed, 'x', ''), ['x']).story.showing).toBeNull()
    expect(new Set(SCENES.map((s) => s.id)).size).toBe(SCENES.length)
  })
})

describe('naming the main character', () => {
  it('starts unnamed, trims, and refuses a blank name', () => {
    const save = newGame()
    expect(save.heroName).toBe('')
    expect(nameHero(save, '   ')).toBe(save)
    const named = nameHero(save, '  Robin ')
    expect(named.heroName).toBe('Robin')
    expect(nameHero(named, '')).toBe(named)
    expect(nameHero(save, 'x'.repeat(40)).heroName).toHaveLength(16)
  })

  it('never shows the old fixed name', () => {
    const text = JSON.stringify(SCENES) + storyLock(nameHero(shop(), 'Robin'), 'factory-floor')
    expect(text).not.toContain('Milo')
    expect(text).toContain('Robin')
  })
})

describe('decorating', () => {
  const at = (x: number, y: number) => ({ on: 'floor' as const, x, y })
  const decorated = (over: Partial<GameSave> = {}) => shop({ coins: 1e5, ...over })

  it('needs the OPEN sign, and sells one of each pet but any number of chairs', () => {
    expect(buyItem(rich(), 'chair', 'a').items).toEqual([])
    let save = decorated()
    for (const id of ['a', 'b']) save = buyItem(buyItem(save, 'chair', id), 'cat', `cat-${id}`)
    expect(save.items.map((i) => i.kind)).toEqual(['chair', 'cat', 'chair'])
    expect(save.coins).toBe(1e5 - 2 * itemInfo('chair').coins - itemInfo('cat').coins)
  })

  it('finds a legal spot for every item it sells', () => {
    for (const kind of ITEM_KINDS) {
      const save = buyItem(decorated(), kind, 'x')
      const bought = save.items[0]!
      expect(bought.at, kind).not.toBeNull()
      expect(whyNot(save, bought, bought.at!), kind).toBeNull()
    }
  })

  it('refuses overlaps, doorways, note spots, streets and building land', () => {
    const save = placeItem(buyItem(buyItem(decorated(), 'sofa', 's'), 'stool', 't'), 's', at(6, 6))
    const why = (x: number, y: number) => whyNot(save, { id: 't', kind: 'stool', turned: false }, at(x, y))
    expect(why(7, 6)).toContain('already')
    expect(why(9, 7)).toContain('doorway')
    expect(why(10, 7)).toContain('doorway')
    expect(why(13, 8)).toContain('notes')
    expect(why(5, 14)).toContain('own land')
    expect(why(18, 1)).toContain('buildings')
    expect(why(4, 6)).toContain('buildings') // where the shop can still grow
    expect(why(6, 7)).toBeNull()
    expect(why(FOLDING_TABLE.x0, FOLDING_TABLE.y0)).toContain('already') // the folding table
    expect(why(RECYCLING_BIN.x0, RECYCLING_BIN.y0)).toContain('buildings') // the recycling bin
    const walk = makeCanStep(save.upgrades, [])
    expect(walk({ x: RECYCLING_BIN.x0 + 1, y: RECYCLING_BIN.y0 }, { x: RECYCLING_BIN.x0, y: RECYCLING_BIN.y0 })).toBe(false)
    expect(whyNot(save, { id: 'r', kind: 'round-rug', turned: false }, at(6, 6))).toBeNull() // rugs go underneath
    expect(whyNot(save, { id: 't', kind: 'stool', turned: false }, { on: 'left', n: 6 })).toContain('floor')
  })

  it('never lets furniture wall Milo in', () => {
    let save = decorated()
    for (const [id, x, y] of [['a', 8, 6], ['b', 8, 7]] as const) save = placeItem(buyItem(save, 'crate', id), id, at(x, y))
    save = placeItem(buyItem(save, 'crate', 'c'), 'c', at(8, 8))
    const walls = makeCanStep(save.upgrades, solidRects(save.items))
    for (const spot of NOTE_SPOTS) expect(findPath(DOOR.inside, spot, walls)).not.toBeNull()
    const outside = { id: 'z', kind: 'fence' as const, turned: false }
    let fenced = save
    for (const [i, p] of [[11, 6], [11, 8], [10, 6], [10, 8]].entries()) {
      fenced = placeItem(buyItem(fenced, 'fence', `f${i}`), `f${i}`, at(p[0]!, p[1]!))
    }
    expect(whyNot(fenced, outside, at(11, 7))).toContain("couldn't get past")
  })

  it('turns, recolors and packs away', () => {
    const save = placeItem(buyItem(decorated(), 'sofa', 's'), 's', at(6, 6))
    expect(turnItem(save, 's').items[0]!.turned).toBe(true)
    const edge = placeItem(save, 's', at(6, 9))
    expect(turnItem(edge, 's')).toBe(edge) // would poke through the wall
    expect(colorItem(save, 's', '#c6dbe8').items[0]!.color).toBe('#c6dbe8')
    expect(colorItem(save, 's', 'red')).toBe(save)
    expect(packItem(save, 's').items[0]!.at).toBeNull()
  })

  it('hangs things on walls that fit', () => {
    const save = placeItem(buyItem(decorated(), 'shelf', 's'), 's', { on: 'left', n: 5 })
    const poster = { id: 'p', kind: 'poster' as const, turned: false }
    expect(whyNot(save, poster, { on: 'left', n: 6 })).toContain('already')
    expect(whyNot(save, poster, { on: 'right', n: 6 })).toBeNull()
    expect(whyNot(save, poster, { on: 'right', n: 10 })).toContain('fit')
  })

  it('sells wallpapers once, and paints the outside only after the Paint Shop', () => {
    const striped = chooseStyle(decorated(), 'stripes')
    expect(striped.look.wallpaper.style).toBe('stripes')
    expect(chooseStyle(chooseStyle(striped, 'plain-wall'), 'stripes').coins).toBe(striped.coins)
    expect(paintShop(striped, 'wallpaper', '#c6dbe8').look.wallpaper.color).toBe('#c6dbe8')
    expect(canPaint(striped, 'roof')).toBe(false)
    expect(paintShop(striped, 'roof', '#c6dbe8')).toBe(striped)
    expect(paintShop(decorated({ upgrades: ['paint-shop'] }), 'roof', '#c6dbe8').look.roof).toBe('#c6dbe8')
  })

  it('keeps everything in place when the shop grows', () => {
    const save = placeItem(buyItem(decorated(), 'sofa', 's'), 's', at(5, 5))
    const bigger = buy(buy(save, 'wider-shop'), 'deeper-shop')
    expect(shopRect(bigger.upgrades)).toEqual({ x0: 3, y0: 3, x1: 10, y1: 10 })
    expect(whyNot(bigger, bigger.items[0]!, bigger.items[0]!.at!)).toBeNull()
  })
})

describe('older saves', () => {
  it('version 3: planes and flights become notes and coins', () => {
    const save = toV5(
      toV4({ ...newGame(), coins: 7, stockpile: 1, planes: 3, deliveries: [{ destination: 'harbor' }], upgrades: ['open-sign', 'bench'] }),
    )
    expect(save).toMatchObject({ coins: 16, reputation: 2, stockpile: 3, planes: [], orders: [{ id: 'crane' }], upgrades: ['open-sign'] })
    expect(save.items.map((i) => i.kind)).toEqual(['bench'])
  })

  it('version 4: every decoration and pet keeps a legal place, and planes keep their abilities', () => {
    const pets = ['cat', 'dog', 'rabbit', 'duck', 'tortoise', 'parrot', 'ball', 'bowl', 'cushion', 'kennel'] as const
    const old: SaveV4 = {
      ...newGame(),
      upgrades: ['open-sign', 'plane-workshop', 'flower-pot', 'bench', 'street-lamp', 'hangar'],
      planes: [{ id: 'p', name: 'Wren', reserved: true, parts: { hold: 2, frame: 1, wings: 3, wax: 3 } }],
      flights: [{ id: 'f', target: 'park', planeIds: ['p'], parcels: 2, leftAt: 0, returnsAt: 1 }],
      petItems: [...pets],
      paint: { walls: 1, roof: 0 },
    }
    const save = toV5(old)
    expect(save.items).toHaveLength(13)
    expect(save.items.filter((i) => !i.at).map((i) => i.kind)).toEqual([])
    expect(save.look).toMatchObject({ walls: '#cfe0c3', roof: '#c8674f' })
    expect(save.planes[0]!.parts).toEqual({ capacity: 2, lift: 1, range: 4, speed: 4, fuel: 0, landing: 0 })
    expect(save.flights[0]!.pay).toBe(16)
    expect(save).not.toHaveProperty('petItems')
  })
})

describe('Milo', () => {
  const everything = UPGRADES.map((u) => u.id)
  const canStep = makeCanStep(everything, [])
  const room = (p: Point) => buildings(everything).find(({ rect: r }) => p.x >= r.x0 && p.x < r.x1 && p.y >= r.y0 && p.y < r.y1)?.id

  it('can reach every note and go inside every building', () => {
    for (const spot of NOTE_SPOTS) expect(findPath(DOOR.inside, spot, canStep)).not.toBeNull()
    for (const b of buildings(everything)) expect(findPath(DOOR.inside, b.door.inside, canStep), b.id).not.toBeNull()
  })

  it('goes in and out only through doors', () => {
    const path = [DOOR.outside, ...findPath(DOOR.outside, { x: 4, y: 4 }, canStep)!]
    const crossings = path.filter((p, i) => i > 0 && room(p) !== room(path[i - 1]!))
    expect(crossings).toEqual([DOOR.inside])
  })

  it('collects a trip of notes, then deposits them together', () => {
    const notes = withNotes(CARRY_LIMIT + 1).worldNotes
    const deposits: WorldNote[][] = []
    const milo = new Milo({ pickUp: () => {}, deposit: (n) => deposits.push(n) })
    milo.setWorld(canStep)
    expect(notes.map((n) => milo.fetch(n))).toEqual([...Array<boolean>(CARRY_LIMIT).fill(true), false])
    expect(milo.fetch(notes[0]!)).toBe(false)
    for (let i = 0; i < 60 * 60 && deposits.length === 0; i++) milo.tick(1 / 60)
    expect(deposits).toHaveLength(1)
    expect(deposits[0]!.map((n) => n.id)).toEqual(notes.slice(0, CARRY_LIMIT).map((n) => n.id))
    expect(milo.busy).toBe(false)
    expect(milo.position).toEqual(DOOR.inside)
  })
})

describe('real tasks feed the game', () => {
  const today = toDay(new Date())
  beforeAll(startGameBridge)
  beforeEach(async () => {
    await Promise.all([db.items.clear(), db.completions.clear(), db.game.clear(), db.rewards.clear()])
  })
  const add = async (title: string, date = today) =>
    (await db.items.get(await createItem({ ...blankFields(date), title })))!
  const save = async () => (await db.game.get('save')) ?? newGame()
  /** Rewards are saved just after the tick, so give them a moment. */
  const settle = () => new Promise((resolve) => setTimeout(resolve, 50))

  it('drops one note per task, however often it is re-ticked', async () => {
    const task = await add('Laundry')
    await add('Still to do')
    for (const done of [true, false, true, false, true]) await setDone(task, today, done)
    await settle()
    expect((await save()).worldNotes.map((n) => n.title)).toEqual(['Laundry'])
    expect((await save()).coins).toBe(0)
  })

  it('pays the all-done bonus once, when the last task of today is ticked', async () => {
    const [a, b] = [await add('A'), await add('B')]
    await setDone(a, today, true)
    await settle()
    expect((await save()).coins).toBe(0)
    await setDone(b, today, true)
    await vi.waitFor(async () => expect((await save()).coins).toBe(ALL_DONE_BONUS))
    await setDone(b, today, false)
    await setDone(b, today, true)
    await setDone(await add('Late extra'), today, true)
    await settle()
    expect((await save()).coins).toBe(ALL_DONE_BONUS)
    expect((await save()).worldNotes).toHaveLength(3)
  })

  it('ignores trashed tasks when checking the day, and other days entirely', async () => {
    const task = await add('Keep')
    const trashed = await add('Never mind')
    const past = await add('Old', '2020-01-01')
    await setDone(past, past.date, true)
    await settle()
    expect((await save()).coins).toBe(0)
    await deleteItem(trashed.id, 'all', today)
    await setDone(task, today, true)
    await vi.waitFor(async () => expect((await save()).coins).toBe(ALL_DONE_BONUS))
  })
})
