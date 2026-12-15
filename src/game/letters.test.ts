import { describe, expect, it } from 'vitest'
import { ACHIEVEMENTS, lettersOf, pinLetter, pinnedQuote, QUOTES, readLetter, recordAchievements } from './logic/letters'
import { newGame } from './logic/rules'

describe('achievement letters', () => {
  it('dates achievements once, and gives letters quotes in the order they arrive', () => {
    let save = recordAchievements(newGame(), { tasks: 1, days: 0 }, '2026-12-01')
    expect(recordAchievements(save, { tasks: 1, days: 0 }, '2026-12-02')).toBe(save)
    save = recordAchievements(save, { tasks: 12, days: 1 }, '2026-12-05')
    const letters = lettersOf(save)
    expect(letters.map((l) => l.achievement.id)).toEqual(['tasks-1', 'days-1', 'tasks-10'])
    expect(letters[0]!.quote).toBe(QUOTES[0])
    expect(letters[0]!.day).toBe('2026-12-01')
    // Only as many quotes as the user has given; later letters wait for theirs.
    expect(letters.filter((l) => l.quote).length).toBe(Math.min(QUOTES.length, 3))
  })

  it('reads and pins only letters that have a quote', () => {
    let save = recordAchievements(newGame(), { tasks: 1000, days: 100 }, '2026-12-01')
    expect(lettersOf(save)).toHaveLength(ACHIEVEMENTS.length)
    const [first, last] = [lettersOf(save)[0]!, lettersOf(save).at(-1)!]
    save = readLetter(save, first.achievement.id)
    expect(lettersOf(save)[0]!.read).toBe(true)
    if (!last.quote) {
      expect(readLetter(save, last.achievement.id)).toBe(save)
      expect(pinLetter(save, last.achievement.id)).toBe(save)
    }
    save = pinLetter(save, first.achievement.id)
    expect(pinnedQuote(save)?.quote).toBe(QUOTES[0])
    expect(pinnedQuote(pinLetter(save, null))).toBeNull()
  })
})
