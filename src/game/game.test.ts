import 'fake-indexeddb/auto'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { toDay } from '../calendar/dates'
import { blankFields, createItem, deleteItem, setDone } from '../calendar/repo'
import { db } from '../db/db'
import { startGameBridge } from './bridge'
import { ALL_DONE_BONUS, CARRY_LIMIT, COINS_PER_NOTE, DESTINATIONS, PLANES_PER_NOTE } from './logic/catalog'
import { Milo } from './logic/milo'
import { buy, collect, deposit, dropNote, foldPlanes, newGame, recycle, sendPlane } from './logic/rules'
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

  it('recycles and folds only what is in the stockpile', () => {
    const save = rich({ coins: 0, stockpile: 2 })
    expect(recycle(save, 2)).toMatchObject({ stockpile: 0, coins: 2 * COINS_PER_NOTE })
    expect(foldPlanes(save, 1)).toMatchObject({ stockpile: 1, planes: PLANES_PER_NOTE })
    for (const bad of [0, -1, 3, 0.5]) {
      expect(recycle(save, bad)).toBe(save)
      expect(foldPlanes(save, bad)).toBe(save)
    }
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

  it('pays a delivery only once it is back, however late it is collected', () => {
    const save = rich({ planes: 1, upgrades: ['open-sign'] })
    const park = DESTINATIONS[0]!
    const flying = sendPlane(save, park.id, 'd1', 0)
    expect(flying.planes).toBe(0)
    expect(sendPlane(flying, park.id, 'd2', 0)).toBe(flying)
    expect(collect(flying, park.minutes * 60_000 - 1)).toBe(flying)
    expect(collect(flying, 1e12)).toMatchObject({
      coins: 100 + park.coins,
      reputation: park.reputation,
      deliveries: [],
    })
  })

  it('makes folding and flying worth more than recycling', () => {
    for (const place of DESTINATIONS) expect(place.coins * PLANES_PER_NOTE).toBeGreaterThan(COINS_PER_NOTE)
  })
})

describe('Milo', () => {
  const allUpgrades = ['open-sign', 'flower-pot', 'bench', 'street-lamp', 'awning'] as const
  const blocked = (x: number, y: number) => isBlocked(x, y, [...allUpgrades])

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
