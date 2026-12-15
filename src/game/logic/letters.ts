import type { GameSave } from './types'

/**
 * Achievements for real-life work, each answered by a letter for the museum with a quote on it.
 * Letters get quotes in the order they arrive: the first letter gets the first quote, and so on.
 * A letter that arrives before there's a quote for it says so, and fills in once one is added here.
 */

export interface Quote {
  text: string
  author: string
}

/** From the user. Add new ones at the end, so letters already read keep their quote. */
export const QUOTES: Quote[] = [
  {
    text: 'It may be that when we no longer know which way to go that we have come to our real journey. The mind that is not baffled is not employed. The impeded stream is the one that sings.',
    author: 'Wendell Berry',
  },
]

/** What the game counts, from the rewards table: tasks finished, and days with everything done. */
export interface Counts {
  tasks: number
  days: number
}

export interface Achievement {
  id: string
  name: string
  reached: (counts: Counts) => boolean
}

const tasks = (n: number): Achievement => ({
  id: `tasks-${n}`,
  name: n === 1 ? 'The first finished task' : `${n} finished tasks`,
  reached: (c) => c.tasks >= n,
})
const days = (n: number): Achievement => ({
  id: `days-${n}`,
  name: n === 1 ? 'A day with everything done' : `${n} days with everything done`,
  reached: (c) => c.days >= n,
})

/** In the order they're usually reached. */
export const ACHIEVEMENTS: Achievement[] = [
  tasks(1),
  days(1),
  tasks(10),
  tasks(25),
  days(7),
  tasks(50),
  tasks(100),
  days(30),
  tasks(250),
  tasks(500),
  days(100),
  tasks(1000),
]

export interface Letter {
  achievement: Achievement
  /** The day it arrived, "YYYY-MM-DD". */
  day: string
  quote: Quote | null
  read: boolean
}

/** Letters received, oldest first. Ties (reached the same day) keep the order of ACHIEVEMENTS. */
export function lettersOf(save: GameSave): Letter[] {
  return ACHIEVEMENTS.filter((a) => save.achievements[a.id])
    .map((achievement) => ({ achievement, day: save.achievements[achievement.id]! }))
    .sort((a, b) => a.day.localeCompare(b.day))
    .map(({ achievement, day }, i) => ({ achievement, day, quote: QUOTES[i] ?? null, read: save.lettersRead.includes(achievement.id) }))
}

/** Dates every achievement reached since last time. Returns the same save if there's nothing new. */
export function recordAchievements(save: GameSave, counts: Counts, day: string): GameSave {
  const fresh = ACHIEVEMENTS.filter((a) => !save.achievements[a.id] && a.reached(counts))
  if (fresh.length === 0) return save
  return { ...save, achievements: { ...save.achievements, ...Object.fromEntries(fresh.map((a) => [a.id, day])) } }
}

/** Opening a letter. A letter still waiting for its quote isn't counted as read. */
export function readLetter(save: GameSave, id: string): GameSave {
  const letter = lettersOf(save).find((l) => l.achievement.id === id)
  if (!letter?.quote || letter.read) return save
  return { ...save, lettersRead: [...save.lettersRead, id] }
}

/** Pins a letter's quote to the dashboard, or unpins it with null. Only one at a time. */
export function pinLetter(save: GameSave, id: string | null): GameSave {
  if (id === save.pinnedLetter) return save
  if (id !== null && !lettersOf(save).find((l) => l.achievement.id === id)?.quote) return save
  return { ...save, pinnedLetter: id }
}

/** The quote pinned to the dashboard, if any. */
export function pinnedQuote(save: GameSave): Letter | null {
  return lettersOf(save).find((l) => l.achievement.id === save.pinnedLetter && l.quote) ?? null
}
