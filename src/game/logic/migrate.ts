import { newGame } from './rules'
import type { GameSave } from './types'

/** The save as it was in database version 3, when planes were a number and each was used once. */
export interface SaveV3 extends Pick<GameSave, 'worldNotes' | 'stockpile' | 'coins' | 'reputation' | 'upgrades' | 'totals'> {
  planes: number
  deliveries: { destination: string }[]
}

const OLD_PAYOUTS: Record<string, readonly [coins: number, reputation: number]> = { park: [4, 1], library: [6, 1], harbor: [9, 2] }

/** Old planes turn back into notes (1 note made 2), and flights still out are paid straight away. */
export function upgradeSave(old: SaveV3): GameSave {
  const payouts = old.deliveries.map((d) => OLD_PAYOUTS[d.destination] ?? ([0, 0] as const))
  return {
    ...newGame(),
    worldNotes: old.worldNotes,
    stockpile: old.stockpile + Math.ceil(old.planes / 2),
    coins: old.coins + payouts.reduce((sum, [coins]) => sum + coins, 0),
    reputation: old.reputation + payouts.reduce((sum, [, reputation]) => sum + reputation, 0),
    upgrades: old.upgrades,
    orders: old.upgrades.includes('open-sign') ? [{ id: 'crane', delivered: 0 }] : [],
    totals: { ...old.totals, folded: 0, delivered: 0 },
  }
}
