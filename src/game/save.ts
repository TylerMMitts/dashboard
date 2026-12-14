import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { dropNote, newGame, payAllDoneBonus } from './logic/rules'
import type { GameSave } from './logic/types'

/** All game reads and writes go through this file. */

/** Fills in anything a newer version of the game has added since this save was written. */
const load = async (): Promise<GameSave> => ({ ...newGame(), ...(await db.game.get('save')) })

/** Undefined while loading. */
export function useGame(): GameSave | undefined {
  return useLiveQuery(load)
}

/**
 * Apply a rule to the saved game. Always works from the stored state inside a transaction, so two
 * browser tabs can't overwrite each other's moves. Returns whether anything changed.
 */
export async function play(rule: (save: GameSave) => GameSave): Promise<boolean> {
  return db.transaction('rw', db.game, async () => {
    const before = await load()
    const after = rule(before)
    if (after === before) return false
    await db.game.put(after)
    return true
  })
}

/** Apply a payout unless this key has been paid before. */
async function payOnce(key: string, rule: (save: GameSave) => GameSave): Promise<void> {
  await db.transaction('rw', db.game, db.rewards, async () => {
    if (await db.rewards.get(key)) return
    await db.rewards.add({ key, at: Date.now() })
    await play(rule)
  })
}

export const rewardTask = (key: string, title: string) => payOnce(key, (save) => dropNote(save, key, title))

const dayKey = (date: string) => `day|${date}`
export const rewardAllDone = (date: string) => payOnce(dayKey(date), payAllDoneBonus)

/** Whether the all-done bonus has been paid for this day. */
export function useAllDonePaid(date: string): boolean {
  return useLiveQuery(async () => (await db.rewards.get(dayKey(date))) !== undefined, [date]) ?? false
}
