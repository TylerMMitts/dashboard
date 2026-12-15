import { useState } from 'react'
import { SketchCard } from '../ui/SketchCard'
import type { UpgradeId } from './logic/catalog'
import { canBuy, upgradeInfo } from './logic/rules'
import { SALE_SIGNS } from './logic/world'
import { ACT_NAMES, closeScene, nextGate, SCENES, storyLock } from './logic/story'
import type { GameSave } from './logic/types'
import { play } from './save'
import { priceText } from './text'

/** Always says which purchase moves the story on. */
export function NextMilestone({ save }: { save: GameSave }) {
  const { act } = save.story
  const gate = nextGate(save)
  if (!gate) {
    return (
      <SketchCard title="Next milestone">
        <p>The story is told, and the shop is yours to run.</p>
        <p className="mt-1 text-base text-pencil">
          New customers post jobs on today's board under Deliveries, and VIPs call as your reputation grows. Milestones go to the museum.
        </p>
      </SketchCard>
    )
  }
  const upgrade = upgradeInfo(gate)
  const lock = storyLock(save, gate)
  return (
    <SketchCard title="Next milestone">
      <p className="text-base text-pencil">
        Act {act}: {ACT_NAMES[act]}
      </p>
      <p className="text-xl">{upgrade.name}</p>
      <p className="text-base text-pencil">{upgrade.blurb}</p>
      <p className="mt-1">{priceText(upgrade)}</p>
      {lock && <p className="mt-2 bg-sticky px-2 py-1">{lock}</p>}
      <p className="mt-2 text-base">
        {canBuy(save, gate) ? 'Ready to buy: tap' : 'Buy it at'} the yellow FOR SALE sign {signPlace(gate)}.
      </p>
    </SketchCard>
  )
}

/** Where an upgrade's for-sale sign stands, in words. */
function signPlace(id: UpgradeId): string {
  const sign = SALE_SIGNS.find((s) => s.upgrades.includes(id))
  if (sign?.id === 'shop') return 'by the shop door'
  if (sign?.id === 'factory-floor') return 'across the side street'
  return 'on its empty lot'
}

/** The scene on screen, one line at a time. Sits under the world and never blocks anything. */
export function StoryDialogue({ sceneId, hero }: { sceneId: string; hero: string }) {
  const [index, setIndex] = useState(0)
  const scene = SCENES.find((s) => s.id === sceneId)
  const close = () => void play((s) => (s.story.showing === sceneId ? closeScene(s) : s))
  if (!scene) return null

  const [speaker, line] = scene.lines[index]!
  const last = index === scene.lines.length - 1
  return (
    <section className="story-dialogue sketch bg-sheet" aria-label="Story">
      <div className="min-h-14" aria-live="polite">
        {speaker && <p className="font-brush text-lg leading-tight">{speaker === 'Hero' ? hero : speaker}</p>}
        <p className={speaker ? '' : 'italic'}>{line}</p>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        {!last && (
          <button className="btn" onClick={close}>
            Skip
          </button>
        )}
        <button className="btn btn-main" onClick={last ? close : () => setIndex(index + 1)}>
          {last ? 'Done' : 'Next'}
        </button>
      </div>
    </section>
  )
}
