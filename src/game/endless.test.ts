import { describe, expect, it } from 'vitest'
import { PART_IDS } from './logic/catalog'
import { boardFor, bringAllIn, isEndless, planBoard, sendBoard, sentToday, VIP_AT, welcomeBack } from './logic/endless'
import { eventOn, EVENT_ITEMS, inSeason } from './logic/events'
import { buyItem } from './logic/items'
import { MILESTONES, recordMilestones } from './logic/museum'
import { foldPlane, land } from './logic/planes'
import { dropNote, newGame } from './logic/rules'
import { hire, work } from './logic/staff'
import type { GameSave } from './logic/types'

const DAY = '2026-12-14'
const endless = (over: Partial<GameSave> = {}): GameSave => {
  const save = foldPlane(
    { ...newGame(), coins: 1000, stockpile: 100, upgrades: ['open-sign', 'plane-workshop', 'second-counter', 'paint-shop', 'factory-floor'] },
    'a',
  )
  // A plane that can reach anywhere with a few parcels.
  const plane = { ...save.planes[0]!, parts: Object.fromEntries(PART_IDS.map((p) => [p, 5])) as GameSave['planes'][0]['parts'] }
  return { ...save, planes: [plane], story: { act: 5, seen: [], showing: null }, ...over }
}

describe('the delivery board', () => {
  it('offers three places a day, the same all day, different the next', () => {
    const today = boardFor(endless(), DAY)
    expect(today).toHaveLength(3)
    expect(new Set(today.map((j) => j.place.id)).size).toBe(3)
    expect(boardFor(endless(), DAY)).toEqual(today)
    const week = ['15', '16', '17', '18', '19'].map((d) => JSON.stringify(boardFor(endless(), `2026-12-${d}`)))
    expect(new Set([...week, JSON.stringify(today)]).size).toBeGreaterThan(3)
    for (const job of today) {
      expect(job.parcels).toBeGreaterThanOrEqual(3)
      expect(job.bonus).toBeGreaterThanOrEqual(30)
    }
  })

  it('waits for endless mode', () => {
    const early = endless({ story: { act: 4, seen: [], showing: null } })
    expect(isEndless(early)).toBe(false)
    expect(sendBoard(early, 0, DAY, 'f', 0)).toBe(early)
  })

  it('uses a note per parcel, pays more than an everyday trip, and stops at the parcels asked for', () => {
    let save = endless()
    const job = boardFor(save, DAY)[0]!
    const sent = sendBoard(save, 0, DAY, 'f1', 0)
    const flight = sent.flights[0]!
    expect(sent.stockpile).toBe(save.stockpile - flight.parcels)
    expect(flight.pay).toBeGreaterThan(job.place.coins * flight.parcels)
    save = land(sent, 1e9)
    expect(save.coins).toBe(1000 + flight.pay)
    // Keep sending until it's full.
    for (let i = 0; i < 10; i++) save = land(sendBoard(save, 0, DAY, `f${i + 2}`, 0), 1e9)
    expect(sentToday(save, DAY, 0)).toBe(job.parcels)
    expect(planBoard(save, job, DAY)).toEqual({ problem: 'All sent' })
    expect(sentToday(save, '2026-12-15', 0)).toBe(0)
  })

  it('brings VIPs with reputation, who pay and are remembered', () => {
    expect(boardFor(endless(), DAY).some((j) => j.vip)).toBe(false)
    const famous = endless({ reputation: VIP_AT[0]! })
    const board = boardFor(famous, DAY)
    expect(board.map((j) => j.vip)).toEqual([false, false, true])
    const back = land(sendBoard(famous, 2, DAY, 'v', 0), 1e9)
    expect(back.vipServed).toBe(1)
    expect(back.reputation).toBeGreaterThan(famous.reputation + 2)
    expect(boardFor(endless({ reputation: VIP_AT[1]! }), DAY).filter((j) => j.vip)).toHaveLength(2)
  })

  it('is flown by the pilot when told to fly the best paying trip', () => {
    const save = { ...hire(endless(), 'pilot'), coins: 1000 }
    expect(work(save, 0, DAY).flights[0]!.target).toMatch(/^board-/)
  })
})

describe('welcome back', () => {
  it('brings every waiting note in once a day, even more than fit on the grass', () => {
    let save = endless({ stockpile: 0 })
    for (let i = 0; i < 20; i++) save = dropNote(save, `n${i}`, '')
    expect(welcomeBack(save, DAY)).toBe(true)
    const after = bringAllIn(save, DAY)
    expect(after).toMatchObject({ stockpile: 20, worldNotes: [] })
    expect(welcomeBack(dropNote(after, 'late', ''), DAY)).toBe(false)
    expect(welcomeBack(dropNote(after, 'late', ''), '2026-12-15')).toBe(true)
  })
})

describe('the museum', () => {
  it('dates each milestone once', () => {
    const save = recordMilestones(endless(), DAY)
    expect(save.museum).toMatchObject({ 'open-sign': DAY, 'factory-floor': DAY, 'first-plane': DAY })
    expect(save.museum.vip).toBeUndefined()
    expect(recordMilestones(save, '2026-12-20')).toBe(save)
    expect(new Set(MILESTONES.map((m) => m.id)).size).toBe(MILESTONES.length)
  })
})

describe('seasonal events', () => {
  it('follow the calendar every year, including over New Year', () => {
    expect(eventOn('2026-12-14')?.id).toBe('winter-lights')
    expect(eventOn('2027-01-06')?.id).toBe('winter-lights')
    expect(eventOn('2027-01-07')).toBeNull()
    expect(eventOn('2030-04-01')?.id).toBe('kite-days')
    expect(eventOn('2026-06-15')).toBeNull()
  })

  it('sell their items only while they last', () => {
    const save = endless()
    const [tree] = EVENT_ITEMS['winter-lights']
    expect(inSeason(tree!, '2026-06-01')).toBe(false)
    expect(buyItem(save, tree!, 'x', '2026-06-01')).toBe(save)
    expect(buyItem(save, tree!, 'x', DAY).items).toHaveLength(1)
    expect(buyItem(save, 'chair', 'y', '2026-06-01').items).toHaveLength(1)
  })
})
