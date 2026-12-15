import { on } from '../events/bus'
import { checkAchievements, rewardAllDone, rewardTask } from './save'

/**
 * Where real life enters the game. These events are the ONLY sources of sticky notes and bonuses;
 * nothing inside the game creates notes. Started from main.tsx because the Game tab is usually closed.
 */
export function startGameBridge(): void {
  checkAchievements().catch((error: unknown) => console.error('Could not check achievements', error))
  on('task:completed', ({ key, title }) => {
    rewardTask(key, title).catch((error: unknown) => console.error('Could not drop a sticky note', error))
  })
  on('day:cleared', ({ date }) => {
    rewardAllDone(date).catch((error: unknown) => console.error('Could not pay the all-done bonus', error))
  })
}
