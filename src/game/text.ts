/** "1 note", "3 notes" */
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** "40 coins and 2 notes" */
export const priceText = ({ coins, notes }: { coins: number; notes: number }) =>
  notes > 0 ? `${count(coins, 'coin')} and ${count(notes, 'note')}` : count(coins, 'coin')

/** "2:05" */
export function timeLeft(ms: number): string {
  const seconds = Math.round(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
