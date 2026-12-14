import type { PenSettings } from './InkLayer'

/** Pen preferences belong to the device, not the note, so they live in localStorage. */
interface Saved extends PenSettings {
  /** A real pen has been used here. Until then fingers draw, which also covers simple rubber-tip pens. */
  penSeen: boolean
  /** The user's own choice for "Draw with finger", once they've made one. */
  fingerDraws: boolean | null
}

const KEY = 'paper-trail:pen'
const DEFAULTS: Saved = { tool: 'pen', color: '#2b2926', size: 1, penSeen: false, fingerDraws: null }

export function loadPen(): Saved {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>) }
  } catch {
    return DEFAULTS
  }
}

export function savePen(saved: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved))
  } catch {
    // Storage is full or blocked. The choice still applies until the note closes.
  }
}

export const fingersDraw = (saved: Saved) => saved.fingerDraws ?? !saved.penSeen
