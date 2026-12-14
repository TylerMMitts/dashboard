/**
 * Everything the game sells and every number that balances it. Change prices here, then update
 * docs/GAME_DESIGN.md.
 */

export const COINS_PER_NOTE = 5
export const PLANES_PER_NOTE = 2
/** Paid once per day, for finishing everything planned for that day. */
export const ALL_DONE_BONUS = 10
/** Most notes Milo can hold at once, so a big pile takes several trips. */
export const CARRY_LIMIT = 5

export type UpgradeId = 'open-sign' | 'flower-pot' | 'bench' | 'street-lamp' | 'awning'

export interface Upgrade {
  id: UpgradeId
  name: string
  blurb: string
  coins: number
  notes: number
  /** Must be bought first. */
  needs?: UpgradeId
}

export const UPGRADES: Upgrade[] = [
  {
    id: 'open-sign',
    name: 'OPEN sign',
    blurb: 'Customers can find you. Unlocks deliveries.',
    coins: 15,
    notes: 0,
  },
  { id: 'flower-pot', name: 'Flower pot', blurb: 'A little color by the door.', coins: 12, notes: 0, needs: 'open-sign' },
  { id: 'bench', name: 'Bench', blurb: 'Somewhere to read the mail.', coins: 25, notes: 1, needs: 'open-sign' },
  { id: 'street-lamp', name: 'Street lamp', blurb: 'Glows warm yellow.', coins: 40, notes: 1, needs: 'open-sign' },
  { id: 'awning', name: 'Striped awning', blurb: 'Now it looks like a real shop.', coins: 60, notes: 2, needs: 'open-sign' },
]

export interface Destination {
  id: string
  name: string
  minutes: number
  coins: number
  reputation: number
}

export const DESTINATIONS: Destination[] = [
  { id: 'park', name: 'The park', minutes: 2, coins: 4, reputation: 1 },
  { id: 'library', name: 'The library', minutes: 5, coins: 6, reputation: 1 },
  { id: 'harbor', name: 'The harbor', minutes: 12, coins: 9, reputation: 2 },
]
