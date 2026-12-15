import { saveCanvasItems, setDone } from '../calendar/repo'
import { toDay } from '../calendar/dates'
import { db } from '../db/db'
import { CanvasError, fetchAssignments, fetchFeed, getAll } from './api'
import { feedAssignments, parseIcs } from './feed'
import { route } from './passThrough'
import { canvasOrigin, isFeedPath } from './proxy'
import { planSync } from './sync'
import type { CanvasSettings, SyncReport } from './types'

/** Every Canvas write. The token stays in this browser's database and only ever goes to the pass-through. */

/** Checks the connection with Canvas, and saves it only if it works. Returns a message for the user, or null when saved. */
export async function connectCanvas(address: string, token: string, fetchImpl: typeof fetch = route(fetch)): Promise<string | null> {
  const typed = address.trim()
  const origin = canvasOrigin(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`)
  if (!origin) return 'Type your school\'s Canvas address, like https://school.instructure.com.'
  const clean = token.trim()
  if (clean.length < 20 || /\s/.test(clean)) return "That doesn't look like a Canvas access token. Copy the whole token, with no spaces."
  try {
    await getAll(origin, clean, '/api/v1/users/self/profile', fetchImpl, true)
  } catch (error) {
    return error instanceof CanvasError ? error.message : "Couldn't check the connection with Canvas."
  }
  const before = await db.canvas.get('settings')
  await db.canvas.put({ id: 'settings', mode: 'token', origin, token: clean, feedPath: '', lastSyncAt: before?.lastSyncAt ?? null, lastReport: before?.lastReport ?? null })
  return null
}

/**
 * Connects with the private calendar feed address (Canvas → Calendar → Calendar Feed), for schools that turn tokens off.
 * Reads the feed once to check it before saving. Returns a message for the user, or null when saved.
 */
export async function connectCanvasFeed(address: string, fetchImpl: typeof fetch = route(fetch)): Promise<string | null> {
  let url: URL
  try {
    url = new URL(address.trim())
  } catch {
    return 'Paste the whole Calendar Feed address, starting with https://.'
  }
  const origin = canvasOrigin(url.href)
  if (!origin || !isFeedPath(url.pathname) || url.search) {
    return 'That isn\'t a Canvas Calendar Feed address. It should look like https://school.instructure.com/feeds/calendars/user_….ics.'
  }
  try {
    parseIcs(await fetchFeed(origin, url.pathname, fetchImpl))
  } catch (error) {
    return error instanceof CanvasError ? error.message : "Couldn't read the feed."
  }
  const before = await db.canvas.get('settings')
  await db.canvas.put({ id: 'settings', mode: 'feed', origin, token: '', feedPath: url.pathname, lastSyncAt: before?.lastSyncAt ?? null, lastReport: before?.lastReport ?? null })
  return null
}

/** Deletes the address and token. Assignments already on the calendar stay. */
export async function forgetCanvas(): Promise<void> {
  await db.canvas.delete('settings')
}

let running: Promise<SyncReport> | null = null

/** Fetches assignments and brings them onto the calendar. Only one sync runs at a time. */
export function syncCanvas(fetchImpl: typeof fetch = route(fetch)): Promise<SyncReport> {
  running ??= runSync(fetchImpl).finally(() => (running = null))
  return running
}

async function runSync(fetchImpl: typeof fetch): Promise<SyncReport> {
  const settings = await db.canvas.get('settings')
  const report: SyncReport = { ok: false, error: '', courses: 0, added: 0, updated: 0, ticked: 0, noDueDate: 0, skipped: 0, closedCourses: 0 }
  if (!settings) return { ...report, error: 'Connect Canvas first.' }
  try {
    const { courses, assignments, closedCourses } =
      settings.mode === 'feed'
        ? { ...feedAssignments(parseIcs(await fetchFeed(settings.origin, settings.feedPath ?? '', fetchImpl))), closedCourses: 0 }
        : await fetchAssignments(settings.origin, settings.token, fetchImpl)
    const existing = await db.items.filter((i) => i.source === 'canvas').toArray()
    const plan = planSync({ origin: settings.origin, courses, assignments, existing, today: toDay(new Date()) })
    await saveCanvasItems(plan.create, plan.update)
    for (const id of plan.tick) {
      const item = await db.items.get(id)
      if (item) await setDone(item, item.date, true)
    }
    Object.assign(report, {
      ok: true,
      courses: courses.length,
      added: plan.create.length,
      updated: plan.update.length - plan.tick.length,
      ticked: plan.tick.length,
      noDueDate: plan.noDueDate,
      skipped: plan.skipped,
      closedCourses,
    })
  } catch (error) {
    report.error = error instanceof CanvasError ? error.message : 'Something went wrong while syncing.'
    if (!(error instanceof CanvasError)) console.error('Canvas sync failed', error instanceof Error ? error.message : error)
  }
  await db.canvas.where('id').equals('settings').modify((s: CanvasSettings) => {
    s.lastSyncAt = Date.now()
    s.lastReport = report
  })
  return report
}
