import { NOTES_PER_PLANE, PART_IDS, PART_PRICES, PARTS, type PartId } from './catalog'
import { foldPlane, isFlying, partPrice, spaces } from './planes'
import type { FactoryLine, GameSave, Plane } from './types'

/**
 * Machines that fold and upgrade planes without the player. They replace the spec's six plane tiers: a
 * plane is its six upgrade tracks, so automating those is the "tree". Every upgrade still costs notes.
 *
 * - A part station keeps one track up to a level. The plane maker runs the stations (staff.ts), at full price.
 * - A factory line keeps planes up to a whole design and can fold new ones, with no staff and a quarter off the coins.
 */

export const STATION_PRICE = { coins: 90, notes: 4 }
export const LINE_PRICES = [
  { coins: 240, notes: 10 },
  { coins: 400, notes: 16 },
]
/** Share of an upgrade's coin price a factory line pays. */
export const LINE_FACTOR = 0.75
export const LINE_SECONDS = 15
export const MAX_LEVEL = PART_PRICES.length

export const hasStations = (save: GameSave) => save.upgrades.includes('second-counter')
export const hasLines = (save: GameSave) => save.upgrades.includes('factory-floor')

// ---------- Spending ----------

/** Runs a rule as if the notes and coins kept for the player weren't there. */
export function withSpare(save: GameSave, rule: (save: GameSave) => GameSave): GameSave {
  const notes = Math.min(save.stockpile, save.staff.keepNotes)
  const coins = Math.min(save.coins, save.staff.keepCoins)
  const lent = { ...save, stockpile: save.stockpile - notes, coins: save.coins - coins }
  const after = rule(lent)
  return after === lent ? save : { ...after, stockpile: after.stockpile + notes, coins: after.coins + coins }
}

/** One level up on one track, paying `factor` of the coins and all of the notes. */
function fit(save: GameSave, plane: Plane, part: PartId, factor: number): GameSave {
  const price = partPrice(plane, part)
  if (!price || isFlying(save, plane)) return save
  const coins = Math.round(price.coins * factor)
  if (save.coins < coins || save.stockpile < price.notes) return save
  return {
    ...save,
    coins: save.coins - coins,
    stockpile: save.stockpile - price.notes,
    planes: save.planes.map((p) => (p.id === plane.id ? { ...p, parts: { ...p.parts, [part]: p.parts[part] + 1 } } : p)),
  }
}

/** Upgrades still to do to bring these planes up to the targets: the lowest levels first, so planes improve evenly. */
function todo(save: GameSave, planes: Plane[], targets: Partial<Record<PartId, number>>) {
  const jobs = planes.flatMap((plane) =>
    PART_IDS.filter((part) => plane.parts[part] < (targets[part] ?? 0)).map((part) => ({ plane, part, level: plane.parts[part] })),
  )
  return jobs.filter((j) => !isFlying(save, j.plane)).sort((a, b) => a.level - b.level)
}

/** Tries each upgrade in turn until one is affordable. */
function fitFirst(save: GameSave, jobs: ReturnType<typeof todo>, factor: number): GameSave {
  for (const { plane, part } of jobs) {
    const after = fit(save, plane, part, factor)
    if (after !== save) return after
  }
  return save
}

// ---------- Part stations ----------

export const canBuyStation = (save: GameSave, part: PartId) =>
  hasStations(save) && !save.stations[part] && save.coins >= STATION_PRICE.coins && save.stockpile >= STATION_PRICE.notes

export function buyStation(save: GameSave, part: PartId): GameSave {
  if (!canBuyStation(save, part)) return save
  return {
    ...save,
    coins: save.coins - STATION_PRICE.coins,
    stockpile: save.stockpile - STATION_PRICE.notes,
    stations: { ...save.stations, [part]: { on: true, target: 1 } },
  }
}

export function setStation(save: GameSave, part: PartId, change: { on?: boolean; target?: number }): GameSave {
  const station = save.stations[part]
  if (!station || (change.target !== undefined && !(change.target >= 0 && change.target <= MAX_LEVEL))) return save
  return { ...save, stations: { ...save.stations, [part]: { ...station, ...change } } }
}

const stationTargets = (save: GameSave) =>
  Object.fromEntries(PART_IDS.flatMap((part) => (save.stations[part]?.on ? [[part, save.stations[part].target]] : [])))

/** Upgrades waiting for the stations. */
export const stationWork = (save: GameSave) => todo(save, save.planes, stationTargets(save))

/** One upgrade by the part stations. Run by the plane maker. */
export const runStations = (save: GameSave) => withSpare(save, (s) => fitFirst(s, stationWork(s), 1))

// ---------- Factory lines ----------

export const nextLinePrice = (save: GameSave) => LINE_PRICES[save.lines.length] ?? null

export function canBuyLine(save: GameSave): boolean {
  const price = nextLinePrice(save)
  return hasLines(save) && price !== null && save.coins >= price.coins && save.stockpile >= price.notes
}

export function buyLine(save: GameSave): GameSave {
  if (!canBuyLine(save)) return save
  const price = nextLinePrice(save)!
  const line: FactoryLine = {
    id: `line-${save.lines.length + 1}`,
    on: true,
    design: Object.fromEntries(PART_IDS.map((part) => [part, 1])) as Record<PartId, number>,
    fold: true,
    which: 'own',
    nextAt: 0,
  }
  return { ...save, coins: save.coins - price.coins, stockpile: save.stockpile - price.notes, lines: [...save.lines, line] }
}

export function changeLine(save: GameSave, id: string, change: Partial<Omit<FactoryLine, 'id' | 'nextAt'>>): GameSave {
  const levels = Object.values(change.design ?? {})
  if (levels.some((n) => !(Number.isInteger(n) && n >= 0 && n <= MAX_LEVEL))) return save
  return { ...save, lines: save.lines.map((l) => (l.id === id ? { ...l, ...change } : l)) }
}

/** What a line pays to make one new plane of its design. */
export function linePlanePrice(line: FactoryLine) {
  let coins = 0
  let notes = NOTES_PER_PLANE
  for (const part of PART_IDS) {
    for (const price of PART_PRICES.slice(0, line.design[part])) {
      coins += Math.round(price.coins * LINE_FACTOR)
      notes += price.notes
    }
  }
  return { coins, notes }
}

export const lineName = (line: FactoryLine) => `Line ${line.id.split('-')[1]}`

const linePlanes = (save: GameSave, line: FactoryLine) =>
  line.which === 'all' ? save.planes : save.planes.filter((p) => p.madeBy === line.id)

/** Finish the planes it's working on, then fold another if there's room. */
function lineStep(save: GameSave, line: FactoryLine, now: number): GameSave {
  return withSpare(save, (s) => {
    const fitted = fitFirst(s, todo(s, linePlanes(s, line), line.design), LINE_FACTOR)
    if (fitted !== s || !line.fold || todo(s, linePlanes(s, line), line.design).length > 0) return fitted
    const id = `${line.id}-${now}`
    const folded = foldPlane(s, id)
    if (folded === s) return s
    return { ...folded, planes: folded.planes.map((p) => (p.id === id ? { ...p, madeBy: line.id } : p)) }
  })
}

/** Every line that's ready does one step. Called by staff.ts's work(). */
export function runLines(save: GameSave, now: number): GameSave {
  let next = save
  for (const { id } of save.lines) {
    const line = next.lines.find((l) => l.id === id)!
    const rest = LINE_SECONDS * 1000
    if (!line.on || (line.nextAt > now && line.nextAt <= now + rest)) continue
    const done = lineStep(next, line, now)
    if (done !== next) next = { ...done, lines: done.lines.map((l) => (l.id === id ? { ...l, nextAt: now + rest } : l)) }
  }
  return next
}

/** What a line is doing, for its card. */
export function lineState(save: GameSave, line: FactoryLine): { working: boolean; text: string } {
  if (!line.on) return { working: false, text: 'Switched off' }
  const jobs = todo(save, linePlanes(save, line), line.design)
  if (withSpare(save, (s) => lineStep(s, line, 0)) !== save) {
    const job = jobs[0]
    return { working: true, text: job ? `Fitting ${PARTS[job.part].fitted[job.level + 1]} to ${job.plane.name}` : 'Folding a new plane' }
  }
  if (jobs.length > 0) return { working: false, text: 'Waiting for spare notes and coins' }
  if (!line.fold) return { working: false, text: 'Every plane matches the design' }
  if (save.planes.length >= spaces(save)) return { working: false, text: 'Every space has a plane' }
  return { working: false, text: 'Waiting for spare notes' }
}
