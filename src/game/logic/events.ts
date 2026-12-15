import type { ItemKind } from './items'

/**
 * Seasonal events. They come back on the same dates every year and only sell special decorations, so
 * nothing in the story ever depends on them.
 */

export type EventId = 'winter-lights' | 'kite-days' | 'seaside-summer' | 'leaf-fall'

export interface GameEvent {
  id: EventId
  name: string
  about: string
  /** "MM-DD", both days included. A range may run over New Year. */
  from: string
  to: string
}

export const EVENTS: GameEvent[] = [
  { id: 'winter-lights', name: 'Winter Lights', about: 'The town strings up paper lanterns for the darkest weeks.', from: '12-01', to: '01-06' },
  { id: 'kite-days', name: 'Kite Days', about: 'Spring winds, and every child in town wants a kite.', from: '03-20', to: '04-20' },
  { id: 'seaside-summer', name: 'Seaside Summer', about: 'The harbor fills with paper boats.', from: '07-01', to: '08-15' },
  { id: 'leaf-fall', name: 'Leaf Fall', about: 'Pumpkins on every step and leaves on every path.', from: '10-01', to: '11-10' },
]

/** The event on this day ("YYYY-MM-DD"), if any. */
export function eventOn(day: string): GameEvent | null {
  const md = day.slice(5)
  return EVENTS.find(({ from, to }) => (from <= to ? md >= from && md <= to : md >= from || md <= to)) ?? null
}

/** The day an event ends, written out, for "until January 6". */
export function endsOn(event: GameEvent): string {
  const [month, date] = event.to.split('-').map(Number)
  return new Date(2000, month! - 1, date).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
}

/** Event items, by event. Their prices and sizes are in items.ts. */
export const EVENT_ITEMS: Record<EventId, ItemKind[]> = {
  'winter-lights': ['paper-tree', 'snowman'],
  'kite-days': ['kite', 'tulips'],
  'seaside-summer': ['beach-umbrella', 'sandcastle'],
  'leaf-fall': ['pumpkins', 'leaf-pile'],
}

export const eventOfItem = (kind: ItemKind): EventId | null =>
  (Object.keys(EVENT_ITEMS) as EventId[]).find((id) => EVENT_ITEMS[id].includes(kind)) ?? null

/** Whether this item can be bought today. Only event items have a season. */
export const inSeason = (kind: ItemKind, day: string) => {
  const event = eventOfItem(kind)
  return event === null || eventOn(day)?.id === event
}
