import { Temporal } from 'temporal-polyfill'
import type { CanvasAssignment, CanvasCourse } from './types'

/**
 * Reads a Canvas calendar feed (iCalendar, RFC 5545) for schools that turn off access tokens. Only the little we need:
 * VEVENTs with their UID, SUMMARY, DTSTART and URL. Canvas names assignments "event-assignment-123" and puts the course
 * in brackets at the end of the summary: "Essay 2 [EDU 701]".
 */

export interface FeedEvent {
  uid: string
  summary: string
  /** An instant, or a whole day for all-day entries. Null if missing or unreadable. */
  start: { at: Date } | { day: string } | null
  url: string
}

export const looksLikeFeed = (text: string) => /^\s*BEGIN:VCALENDAR/i.test(text)

export function parseIcs(text: string): FeedEvent[] {
  // Long lines are folded: a line break followed by a space or tab continues the line before.
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n')
  const events: FeedEvent[] = []
  let event: Record<string, { params: Record<string, string>; value: string }> | null = null
  for (const line of lines) {
    if (/^BEGIN:VEVENT$/i.test(line)) event = {}
    else if (/^END:VEVENT$/i.test(line) && event) {
      events.push({
        uid: event.UID?.value ?? '',
        summary: unescape(event.SUMMARY?.value ?? ''),
        start: event.DTSTART ? readStart(event.DTSTART.value, event.DTSTART.params) : null,
        url: event.URL?.value ?? '',
      })
      event = null
    } else if (event) {
      const parsed = readLine(line)
      if (parsed && !(parsed.name in event)) event[parsed.name] = parsed
    }
  }
  return events
}

/** "DTSTART;TZID=\"America/Chicago\":20261215T235900" → name, params and value. Colons inside quotes don't end the name. */
function readLine(line: string): { name: string; params: Record<string, string>; value: string } | null {
  let quoted = false
  let split = -1
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted
    else if (line[i] === ':' && !quoted) {
      split = i
      break
    }
  }
  if (split < 0) return null
  const [name = '', ...rest] = line.slice(0, split).split(';')
  const params: Record<string, string> = {}
  for (const p of rest) {
    const eq = p.indexOf('=')
    if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, '')
  }
  return { name: name.toUpperCase(), params, value: line.slice(split + 1) }
}

const unescape = (text: string) => text.replace(/\\([\\;,nN])/g, (_, c: string) => (c === 'n' || c === 'N' ? '\n' : c)).trim()

function readStart(value: string, params: Record<string, string>): FeedEvent['start'] {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/)
  if (!m) return null
  const [, y, mo, d, h, mi, s = '00', z] = m
  if (params.VALUE === 'DATE' || h === undefined) return { day: `${y}-${mo}-${d}` }
  if (z) return { at: new Date(Date.UTC(+y!, +mo! - 1, +d!, +h, +mi!, +s)) }
  const plain = `${y}-${mo}-${d}T${h}:${mi}:${s}`
  if (params.TZID) {
    try {
      return { at: new Date(Temporal.PlainDateTime.from(plain).toZonedDateTime(params.TZID).epochMilliseconds) }
    } catch {
      // An unknown zone name: read it as this device's time, the best guess left.
    }
  }
  return { at: new Date(+y!, +mo! - 1, +d!, +h, +mi!, +s) }
}

/** The feed's assignments in the API's shape, so one sync plan serves both ways of connecting. */
export function feedAssignments(events: FeedEvent[]): { courses: CanvasCourse[]; assignments: CanvasAssignment[] } {
  const courses: CanvasCourse[] = []
  const assignments: CanvasAssignment[] = []
  for (const e of events) {
    const id = e.uid.match(/assignment-(override-)?(\d+)/)
    if (!id) continue // Calendar events (class meetings, office hours) aren't assignments.
    const named = e.summary.match(/^(.*\S)\s*\[([^\]]+)\]$/)
    const name = (named?.[1] ?? e.summary) || 'Untitled assignment'
    const courseName = named?.[2]?.trim() ?? ''
    let course = courses.find((c) => c.name === courseName)
    if (courseName && !course) courses.push((course = { id: courses.length + 1, name: courseName, course_code: courseName }))
    assignments.push({
      id: id[1] ? `override-${id[2]}` : Number(id[2]),
      course_id: course?.id ?? 0,
      name,
      due_at: e.start && 'at' in e.start ? e.start.at.toISOString() : null,
      due_day: e.start && 'day' in e.start ? e.start.day : undefined,
      html_url: e.url,
      points_possible: null,
      // The feed never says whether something was submitted.
      submission: undefined,
    })
  }
  return { courses, assignments }
}

