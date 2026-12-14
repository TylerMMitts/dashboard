/**
 * The event bus: the ONLY link between the dashboard and the game.
 * Dashboard code emits, game code listens, and neither imports the other.
 */

export interface TaskCompleted {
  /**
   * Identifies one completion for good: the same key again means the same piece of work, re-ticked.
   * Listeners that hand out rewards must ignore keys they have already rewarded.
   */
  key: string
  taskId: string
  /** The day the task was scheduled for, "YYYY-MM-DD" (not necessarily the day it was ticked). */
  occurrenceDate: string
  title: string
  source: 'local' | 'canvas'
  /** Epoch milliseconds. */
  completedAt: number
}

/** Everything planned for today is ticked. Can fire again the same day if a task is added or re-ticked. */
export interface DayCleared {
  date: string
}

/** Every event in the app. Add new ones here to get typed `emit` and `on`. */
export interface AppEvents {
  'task:completed': TaskCompleted
  'day:cleared': DayCleared
}

type Listener<K extends keyof AppEvents> = (payload: AppEvents[K]) => void

const listeners: { [K in keyof AppEvents]: Set<Listener<K>> } = {
  'task:completed': new Set(),
  'day:cleared': new Set(),
}

/** Subscribe. Returns the unsubscribe function. */
export function on<K extends keyof AppEvents>(type: K, listener: Listener<K>): () => void {
  listeners[type].add(listener)
  return () => {
    listeners[type].delete(listener)
  }
}

/** A listener that throws is logged and skipped, so a game bug can never break the dashboard. */
export function emit<K extends keyof AppEvents>(type: K, payload: AppEvents[K]): void {
  for (const listener of [...listeners[type]]) {
    try {
      listener(payload)
    } catch (error) {
      console.error(`"${type}" listener failed`, error)
    }
  }
}
