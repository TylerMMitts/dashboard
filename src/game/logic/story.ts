import { STORY_ORDERS, type UpgradeId } from './catalog'
import { heroName } from './hero'
import type { Act, GameSave } from './types'

/**
 * The story. Acts change only when a gate is bought; nothing here looks at the clock. Within an act,
 * the next scene plays when Milo is back at the shop: after a deposit or when a plane is welcomed home.
 */

/** 'Hero' is shown as the name the player chose. */
export type Speaker = 'Hero' | 'Juno' | 'Ms. Vex' | 'Mr. Abara' | ''

export interface Scene {
  id: string
  act: Act
  /** Extra condition. Without one, it plays at the next chance. */
  when?: (save: GameSave) => boolean
  /** An empty speaker is the narrator. */
  lines: [Speaker, string][]
}

const has = (id: UpgradeId) => (save: GameSave) => save.upgrades.includes(id)
const finished = (id: string) => (save: GameSave) => save.finishedOrders.includes(id)
const schoolParcels = (save: GameSave) => save.orders.find((o) => o.id === 'school')?.delivered ?? 0

/** In order: at each chance, the first unseen scene of the current act whose condition holds is shown. */
export const SCENES: Scene[] = [
  // Act 1: The Empty Shop
  {
    id: 'empty-shop', act: 1, when: (s) => !has('open-sign')(s),
    lines: [
      ['Hero', "So this is Grandpa's old paper shop. Dusty, empty... and mine."],
      ['Hero', 'These notes are good paper. Recycling a few should pay for an OPEN sign.'],
    ],
  },
  {
    id: 'first-customer', act: 1, when: has('open-sign'),
    lines: [
      ['Juno', "You're open! I made a paper crane for my gran. Can you get it to her, over by the park?"],
      ['Hero', "By air, even. I'll fold a plane. Three notes should do it."],
    ],
  },
  {
    id: 'crane-delivered', act: 1, when: finished('crane'),
    lines: [
      ['Juno', 'Gran put it on her windowsill. She says nobody sends paper anymore.'],
      ['Hero', 'Then somebody should. I need a proper workshop for these planes.'],
    ],
  },
  // Act 2: The Rival
  {
    id: 'rival-arrives', act: 2,
    lines: [
      ['', 'A glass building has gone up across the road. The sign says ZEROPAPER CO.'],
      ['Ms. Vex', 'Paper? How crinkly. My drones will have this town paperless.'],
      ['Hero', 'Crinkly is the best part. And now I can make these planes better.'],
    ],
  },
  {
    id: 'rival-taunt', act: 2, when: (s) => s.planes.some((p) => Object.values(p.parts).some((level) => level > 0)),
    lines: [
      ['Ms. Vex', 'You upgraded a paper airplane. Adorable. My drones have an app.'],
      ['Hero', 'Mine has a cup holder. Well. A paper clip.'],
    ],
  },
  {
    id: 'rival-update', act: 2, when: (s) => s.totals.delivered >= 6,
    lines: [
      ['Ms. Vex', 'The drones are installing an update. All of them. Could you possibly deliver one letter?'],
      ['Hero', 'One letter, coming up. No password needed.'],
      ['Hero', "The line's out the door lately. One counter isn't enough."],
    ],
  },
  // Act 3: The Big Order
  {
    id: 'school-order', act: 3,
    lines: [
      ['Mr. Abara', 'Hill Street School is raising money for a new library roof. Could you fold fifty little planes for our fair?'],
      ['Hero', "Fifty! Packed five to a parcel, that's ten parcels. We'll fly them over as they're ready."],
    ],
  },
  {
    id: 'school-half', act: 3, when: (s) => schoolParcels(s) >= 5,
    lines: [
      ['Mr. Abara', "Half of them are here already! The kids keep 'testing' them."],
      ['Ms. Vex', 'We offered the school a video of a plane. They said no. Strange.'],
    ],
  },
  {
    id: 'school-done', act: 3, when: finished('school'),
    lines: [
      ['Mr. Abara', 'Every plane sold, and the roof is paid for. The kids painted you a thank-you card.'],
      ['Hero', "It's so... colorful. You know what this street needs? Paint."],
    ],
  },
  // Act 4: The Paper Festival
  {
    id: 'festival-news', act: 4,
    lines: [
      ['Juno', 'Your shop looks amazing! The whole street wants to match. The mayor is calling it the Paper Festival!'],
      ['Hero', 'A festival? For paper? Grandpa would have loved this.'],
    ],
  },
  {
    id: 'festival-day', act: 4,
    lines: [
      ['', 'Lanterns, kites and streamers, all the way down the street.'],
      ['Juno', "Gran's here! She brought the crane."],
    ],
  },
  {
    id: 'rival-visits', act: 4,
    lines: [
      ['Ms. Vex', "I only came to look. Is that... a letter? For me? It's handwritten."],
      ['Hero', 'You can keep it. That was sort of the idea.'],
    ],
  },
  {
    id: 'rival-closes', act: 4,
    lines: [
      ['Ms. Vex', "I'm closing ZeroPaper. I've read that letter nine times. Nobody reads an update nine times."],
      ['Ms. Vex', 'The building is yours if you can use it. It has a very large floor.'],
      ['Hero', 'A very large floor... I could fit a whole factory in there.'],
    ],
  },
  // Act 5: Endless
  {
    id: 'endless', act: 5,
    lines: [
      ['Ms. Vex', 'So. Are you hiring?'],
      ['Hero', 'Can you fold?'],
      ['', 'And so the paper trail went on, one note at a time.'],
    ],
  },
]

export const ACT_NAMES: Record<Act, string> = {
  1: 'The Empty Shop',
  2: 'The Rival',
  3: 'The Big Order',
  4: 'The Paper Festival',
  5: 'Endless',
}

/** Buying one of these starts the act. */
const ACT_GATES: Partial<Record<UpgradeId, Act>> = {
  'plane-workshop': 2,
  'second-counter': 3,
  'paint-shop': 4,
  'factory-floor': 5,
}
const GATES: UpgradeId[] = ['open-sign', 'plane-workshop', 'second-counter', 'paint-shop', 'factory-floor']

/** Show the next scene if one is due. Never interrupts one already on screen. */
export function tellStory(save: GameSave): GameSave {
  const { act, seen, showing } = save.story
  if (showing) return save
  const next = SCENES.find((s) => s.act === act && !seen.includes(s.id) && (s.when?.(save) ?? true))
  return next ? { ...save, story: { ...save.story, showing: next.id } } : save
}

export function closeScene(save: GameSave): GameSave {
  const { seen, showing } = save.story
  return showing ? { ...save, story: { ...save.story, seen: [...seen, showing], showing: null } } : save
}

/** Called right after a purchase. Story gates play their scene straight away. */
export function afterPurchase(save: GameSave, id: UpgradeId): GameSave {
  if (!GATES.includes(id)) return save
  const closed = closeScene(save)
  return tellStory({ ...closed, story: { ...closed.story, act: ACT_GATES[id] ?? closed.story.act } })
}

/** Why an upgrade can't be sold yet, or null if the story allows it. */
export function storyLock(save: GameSave, id: UpgradeId): string | null {
  if (id === 'plane-workshop' && !finished('crane')(save)) return "Deliver Juno's paper crane first."
  if (id === 'paint-shop' && !finished('school')(save)) {
    const total = STORY_ORDERS.find((o) => o.id === 'school')!.parcels
    return `Finish the school's order first (${schoolParcels(save)} of ${total} parcels).`
  }
  if (id === 'factory-floor' && !save.story.seen.includes('rival-closes')) {
    return `Enjoy the Paper Festival first. It goes on each time ${heroName(save)} brings in notes or you collect a payment.`
  }
  return null
}

/** The upgrade that moves the story on, or null once it's all told. */
export const nextGate = (save: GameSave): UpgradeId | null => GATES.find((id) => !save.upgrades.includes(id)) ?? null
