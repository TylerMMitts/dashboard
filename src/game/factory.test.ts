import { describe, expect, it } from 'vitest'
import { PART_IDS, PART_PRICES } from './logic/catalog'
import {
  buyLine,
  buyStation,
  changeLine,
  LINE_FACTOR,
  LINE_PRICES,
  linePlanePrice,
  lineState,
  setStation,
  STATION_PRICE,
} from './logic/factory'
import { foldPlane } from './logic/planes'
import { newGame } from './logic/rules'
import { hire, work } from './logic/staff'
import type { GameSave } from './logic/types'

const DAY = '2026-12-14'
const base = (over: Partial<GameSave> = {}): GameSave => ({
  ...newGame(),
  coins: 5000,
  stockpile: 200,
  upgrades: ['open-sign', 'plane-workshop', 'second-counter', 'paint-shop', 'hangar', 'factory-floor'],
  ...over,
})
function shift(save: GameSave, seconds = 600) {
  for (let t = 0; t < seconds; t += 2) save = work(save, t * 1000, DAY)
  return save
}
/** Coins and notes, counting each note as a task's worth. */
const spent = (before: GameSave, after: GameSave) => ({ coins: before.coins - after.coins, notes: before.stockpile - after.stockpile })

describe('part stations', () => {
  it('are bought once each, after the Second Counter', () => {
    const save = buyStation(base(), 'capacity')
    expect(spent(base(), save)).toEqual(STATION_PRICE)
    expect(buyStation(save, 'capacity')).toBe(save)
    const early = base({ upgrades: ['open-sign', 'plane-workshop'] })
    expect(buyStation(early, 'capacity')).toBe(early)
  })

  it('upgrade planes at full price, but only with the plane maker on duty', () => {
    let save = foldPlane(foldPlane(base(), 'a'), 'b')
    save = setStation(buyStation(save, 'range'), 'range', { target: 2 })
    expect(shift(save)).toBe(save) // nobody to run it
    const staffed = { ...hire(save, 'maker'), planes: save.planes, stockpile: save.stockpile }
    // Folding comes first: 2 spaces at the shop and 4 in the hangar.
    const after = shift(staffed, 3600)
    expect(after.planes).toHaveLength(6)
    expect(after.planes.every((p) => p.parts.range === 2 && p.parts.capacity === 0)).toBe(true)
    const upgrades = 6 * (PART_PRICES[0]!.coins + PART_PRICES[1]!.coins)
    expect(staffed.coins - after.coins).toBe(upgrades + 4) // and one day's wage
  })

  it('leave the notes and coins kept for the player', () => {
    let save = buyStation(foldPlane(base(), 'a'), 'speed')
    save = { ...hire(save, 'maker'), planes: save.planes, upgrades: [...save.upgrades.filter((u) => u !== 'hangar')] }
    const poor = { ...save, coins: 60, stockpile: 6, staff: { ...save.staff, keepCoins: 50, keepNotes: 5 } }
    // 10 spare coins, 1 spare note: not enough for 20 coins.
    expect(shift(poor).planes[0]!.parts.speed).toBe(0)
    expect(shift({ ...poor, coins: 74 }).planes[0]!.parts.speed).toBe(1)
  })
})

describe('factory lines', () => {
  it('need the Factory Floor, and the second costs more', () => {
    expect(buyLine(base({ upgrades: ['paint-shop'] })).lines).toHaveLength(0)
    const two = buyLine(buyLine(base()))
    expect(spent(base(), two)).toEqual({ coins: LINE_PRICES[0]!.coins + LINE_PRICES[1]!.coins, notes: LINE_PRICES[0]!.notes + LINE_PRICES[1]!.notes })
    expect(buyLine(two)).toBe(two)
  })

  it('fold planes to their design for a quarter less, until every space is full', () => {
    let save = buyLine(base())
    const id = save.lines[0]!.id
    save = changeLine(save, id, { design: { ...save.lines[0]!.design, capacity: 3, lift: 2, landing: 0 } })
    const line = save.lines[0]!
    const price = linePlanePrice(line)
    const start = save
    save = shift(save, 3600)
    expect(save.planes).toHaveLength(6)
    expect(save.planes.every((p) => p.madeBy === id && p.parts.capacity === 3 && p.parts.lift === 2 && p.parts.range === 1)).toBe(true)
    expect(spent(start, save)).toEqual({ coins: 6 * price.coins, notes: 6 * price.notes })
    expect(price.coins).toBe(Math.round(20 * LINE_FACTOR) * 5 + Math.round(40 * LINE_FACTOR) * 2 + Math.round(70 * LINE_FACTOR))
    expect(lineState(save, line).text).toBe('Every space has a plane')
  })

  it("leave the player's own planes alone unless told otherwise", () => {
    let save = buyLine(foldPlane(base(), 'mine'))
    const id = save.lines[0]!.id
    save = changeLine(save, id, { fold: false })
    expect(shift(save)).toBe(save)
    const all = shift(changeLine(save, id, { which: 'all' }))
    expect(PART_IDS.every((part) => all.planes[0]!.parts[part] === 1)).toBe(true)
  })

  it('stop when switched off, and refuse impossible designs', () => {
    const save = buyLine(base())
    const id = save.lines[0]!.id
    const off = changeLine(save, id, { on: false })
    expect(shift(off)).toBe(off)
    expect(changeLine(save, id, { design: { ...save.lines[0]!.design, speed: 6 } })).toBe(save)
  })
})
