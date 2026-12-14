import 'fake-indexeddb/auto'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { toDay } from '../calendar/dates'
import { blankFields, createItem, deleteItem, setDone } from '../calendar/repo'
import { db } from '../db/db'
import { startGameBridge } from './bridge'
import { ALL_DONE_BONUS, BIG_ORDERS, CARRY_LIMIT, COINS_PER_NOTE, DESTINATIONS, PART_IDS, UPGRADES } from './logic/catalog'
import { upgradeSave } from './logic/migrate'
import { Milo } from './logic/milo'
import { foldPlane, sendOrder, sendTrip, setReserved, spaces, upgradePart } from './logic/planes'
import { buy, buyPetItem, collect, deposit, dropNote, newGame, paintShop, recycle } from './logic/rules'
import { closeScene, nextGate, SCENES, storyLock } from './logic/story'
import type { GameSave, WorldNote } from './logic/types'
import { DOOR, findPath, isBlocked, NOTE_SPOTS } from './logic/world'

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
    expect(buy(save, 'bench')).toBe(save) // needs the OPEN sign
    const open = buy(save, 'open-sign')
    expect(open).toMatchObject({ coins: 85, upgrades: ['open-sign'] })
    expect(buy(open, 'open-sign')).toBe(open)
    expect(buy(open, 'bench')).toMatchObject({ coins: 60, stockpile: 9 })
    const poor = rich({ coins: 14 })
    expect(buy(poor, 'open-sign')).toBe(poor)
  })

  it('sells pets once the shop is open, one of each', () => {
    expect(buyPetItem(rich(), 'cat').petItems).toEqual([])
    const withCat = buyPetItem(rich({ upgrades: ['open-sign'] }), 'cat')
    expect(withCat).toMatchObject({ coins: 40, petItems: ['cat'] })
    expect(buyPetItem({ ...withCat, coins: 500 }, 'cat').petItems).toEqual(['cat'])
  })

  it('paints only after the Paint Shop, with real colors', () => {
    expect(paintShop(newGame(), 'walls', 1).paint).toBeNull()
    const save = rich({ paint: { walls: 0, roof: 0 } })
    expect(paintShop(save, 'walls', 2).paint).toEqual({ walls: 2, roof: 0 })
    expect(paintShop(save, 'roof', 99)).toBe(save)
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

  it('come back, use a note per parcel, and pay only once they are back', () => {
    const save = fleet(shop(), 1)
    const flying = sendTrip(save, 'park', 'f1', 0)
    expect(flying.stockpile).toBe(save.stockpile - 1)
    expect(sendTrip(flying, 'park', 'f2', 0)).toBe(flying)
    const park = DESTINATIONS[0]!
    expect(collect(flying, 119_999)).toBe(flying)
    const home = collect(flying, LATER)
    expect(home).toMatchObject({ coins: save.coins + park.coins, reputation: 1, flights: [] })
    expect(home.planes).toHaveLength(1)
    const noNotes = { ...home, stockpile: 0 }
    expect(sendTrip(noNotes, 'park', 'f3', 0)).toBe(noNotes)
  })

  it('carry more, lift more, fly farther and faster once upgraded', () => {
    const plain = fleet(shop(), 1)
    expect(sendTrip(plain, 'harbor', 'f', 0)).toBe(plain) // out of range
    const wings = upgradePart(plain, 'p0', 'wings')
    expect(sendTrip(wings, 'harbor', 'f', 0).flights[0]).toMatchObject({ parcels: 1, returnsAt: 360_000 })
    const hold = upgradePart(wings, 'p0', 'hold')
    expect(sendTrip(hold, 'harbor', 'f', 0).flights[0]).toMatchObject({ parcels: 1 }) // frame lifts just one
    const frame = upgradePart(upgradePart(hold, 'p0', 'frame'), 'p0', 'wax')
    expect(sendTrip(frame, 'harbor', 'f', 0).flights[0]).toMatchObject({ parcels: 2, returnsAt: 288_000 })
  })

  it('cannot be upgraded past the top, while flying, or without a workshop', () => {
    let save = fleet(shop(), 1)
    for (let i = 0; i < 5; i++) save = upgradePart(save, 'p0', 'hold')
    expect(save.planes[0]!.parts.hold).toBe(3)
    const flying = sendTrip(save, 'park', 'f', 0)
    expect(upgradePart(flying, 'p0', 'wax')).toBe(flying)
    const noShop = { ...save, upgrades: ['open-sign' as const] }
    expect(upgradePart(noShop, 'p0', 'wax')).toBe(noShop)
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
    for (const plane of save.planes) for (const part of PART_IDS) for (let i = 0; i < 3; i++) save = upgradePart(save, plane.id, part)
    for (const order of BIG_ORDERS) {
      const waiting = { ...save, orders: [{ id: order.id, delivered: 0 }] }
      expect(sendOrder(waiting, order.id, 'f', 0).flights, order.id).toHaveLength(1)
    }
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
      expect(perAct).toEqual(useDeliveries ? [11, 13, 26, 55] : [13, 22, 36, 95])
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

it('turns a version 3 save into notes, coins and the first order', () => {
  const save = upgradeSave({
    ...newGame(),
    coins: 7,
    stockpile: 1,
    planes: 3,
    deliveries: [{ destination: 'harbor' }],
    upgrades: ['open-sign', 'bench'],
  })
  expect(save).toMatchObject({ coins: 16, reputation: 2, stockpile: 3, planes: [], orders: [{ id: 'crane' }] })
})

describe('Milo', () => {
  const blocked = (x: number, y: number) => isBlocked(x, y, UPGRADES.map((u) => u.id))

  it('can reach every spot and the door with every decoration in place', () => {
    for (const spot of NOTE_SPOTS) expect(findPath(DOOR, spot, blocked)).not.toBeNull()
  })

  it('walks around the shop, not through it', () => {
    const path = findPath({ x: 2, y: 5 }, DOOR, blocked)!
    expect(path.at(-1)).toEqual(DOOR)
    expect(path.some((p) => blocked(p.x, p.y))).toBe(false)
  })

  it('collects a trip of notes, then deposits them together', () => {
    const notes = withNotes(CARRY_LIMIT + 1).worldNotes
    const deposits: WorldNote[][] = []
    const milo = new Milo({ pickUp: () => {}, deposit: (n) => deposits.push(n) })
    milo.setBlocked(blocked)
    expect(notes.map((n) => milo.fetch(n))).toEqual([...Array<boolean>(CARRY_LIMIT).fill(true), false])
    expect(milo.fetch(notes[0]!)).toBe(false)
    for (let i = 0; i < 60 * 60 && deposits.length === 0; i++) milo.tick(1 / 60)
    expect(deposits).toHaveLength(1)
    expect(deposits[0]!.map((n) => n.id)).toEqual(notes.slice(0, CARRY_LIMIT).map((n) => n.id))
    expect(milo.busy).toBe(false)
    expect(milo.position).toEqual(DOOR)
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
