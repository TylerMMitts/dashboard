import { useSyncExternalStore } from 'react'
import { work } from './logic/staff'
import { play } from './save'

/** Keeps the employees working while the app is open, on any tab. Started from main.tsx. */

const EVERY = 2000

/** Notes the main character is fetching right now, so the runner leaves them alone. Filled by the Game tab. */
export const heroNotes = new Set<string>()

/** Local day, "YYYY-MM-DD". */
const dayOf = (now: number) => new Date(now).toLocaleDateString('en-CA')

export function startStaff(): void {
  const tick = async () => {
    // An app in the background isn't being used, so it costs no wages.
    if (!document.hidden) {
      const now = Date.now()
      await play((save) => work(save, now, dayOf(now), heroNotes)).catch((error: unknown) =>
        console.error('The employees could not work', error),
      )
    }
    setTimeout(() => void tick(), EVERY)
  }
  void tick()
}

function everyHalfMinute(change: () => void) {
  const timer = setInterval(change, 30_000)
  return () => clearInterval(timer)
}

/** Today, as wages count it. */
export const useWorkday = () => useSyncExternalStore(everyHalfMinute, () => dayOf(Date.now()))
