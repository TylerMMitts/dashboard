import { MAX_NAME } from './catalog'
import type { GameSave } from './types'

/**
 * The player names the main character when the game first opens. The code and docs call them Milo
 * throughout; anything shown to the player must use these helpers instead.
 */

export function nameHero(save: GameSave, name: string): GameSave {
  const heroName = name.trim().slice(0, MAX_NAME).trim()
  return heroName === '' || heroName === save.heroName ? save : { ...save, heroName }
}

/** "Robin", or a stand-in until the player has chosen. Starts a sentence. */
export const heroName = (save: GameSave) => save.heroName || 'Your shopkeeper'

export const shopTitle = (save: GameSave) => (save.heroName ? `${save.heroName}'s shop` : 'Your shop')
