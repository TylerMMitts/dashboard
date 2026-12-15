import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { addDays, toDay } from '../calendar/dates'
import { db } from '../db/db'
import { on } from '../events/bus'
import { nextPage } from './api'
import { canvasProxy, PROXY_PATH, type ProxyRequest } from './proxy'
import { connectCanvas, forgetCanvas, syncCanvas } from './repo'
import { planSync } from './sync'
import type { CanvasAssignment } from './types'

const ORIGIN = 'https://school.instructure.com'
const TOKEN = 'test-token-0000000000000000000000'
const ok: ProxyRequest = {
  method: 'GET',
  path: '/api/v1/courses?per_page=100',
  headers: { 'sec-fetch-site': 'same-origin', 'x-canvas-base': ORIGIN, authorization: `Bearer ${TOKEN}` },
}
const json = (body: unknown, headers: Record<string, string> = {}, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } })

/** A due time `days` from today at 11:59 PM local, as Canvas sends it (UTC). */
const dueIn = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(23, 59, 0, 0)
  return d.toISOString()
}

describe('the pass-through', () => {
  it('forwards a good request with only the token, and passes on the page links', async () => {
    let seen: { url: string; init: RequestInit } | null = null
    const answer = await canvasProxy(ok, async (url, init) => {
      seen = { url: String(url), init: init! }
      return json([{ id: 1 }], { link: `<${ORIGIN}/api/v1/courses?page=2>; rel="next"`, 'set-cookie': 'secret=1' })
    })
    expect(seen!.url).toBe(`${ORIGIN}/api/v1/courses?per_page=100`)
    expect(seen!.init.headers).toEqual({ authorization: `Bearer ${TOKEN}`, accept: 'application/json' })
    expect(seen!.init.redirect).toBe('manual')
    expect(answer.status).toBe(200)
    expect(answer.headers['x-canvas-link']).toContain('page=2')
    expect(answer.headers).not.toHaveProperty('set-cookie')
  })

  it('refuses anything else, without calling out', async () => {
    const never = async () => {
      throw new Error('should not be called')
    }
    const cases: [Partial<ProxyRequest>, number][] = [
      [{ method: 'POST' }, 405],
      [{ headers: { ...ok.headers, 'sec-fetch-site': 'cross-site' } }, 403],
      [{ headers: { ...ok.headers, 'sec-fetch-site': undefined } }, 403],
      [{ headers: { ...ok.headers, 'x-canvas-base': 'http://school.instructure.com' } }, 400],
      [{ headers: { ...ok.headers, 'x-canvas-base': 'https://user:pw@school.instructure.com' } }, 400],
      [{ path: '/login/oauth2/token' }, 400],
      [{ path: '/api/v1/../../admin' }, 400],
      [{ headers: { ...ok.headers, authorization: undefined } }, 401],
    ]
    for (const [change, status] of cases) expect((await canvasProxy({ ...ok, ...change }, never)).status).toBe(status)
  })

  it("doesn't follow redirects, and explains timeouts", async () => {
    expect((await canvasProxy(ok, async () => new Response(null, { status: 302, headers: { location: 'https://evil.example' } }))).status).toBe(502)
    const slow = await canvasProxy(ok, async () => {
      throw Object.assign(new Error('late'), { name: 'TimeoutError' })
    })
    expect(JSON.parse(slow.body).proxyError).toMatch(/too long/)
  })

  it('only follows next links on the same Canvas', () => {
    expect(nextPage(`<${ORIGIN}/api/v1/x?page=2>; rel="next", <${ORIGIN}/api/v1/x?page=9>; rel="last"`, ORIGIN)).toBe('/api/v1/x?page=2')
    expect(nextPage('<https://evil.example/api/v1/x>; rel="next"', ORIGIN)).toBeNull()
    expect(nextPage(null, ORIGIN)).toBeNull()
  })
})

const assignment = (id: number, due: string | null, extra: Partial<CanvasAssignment> = {}): CanvasAssignment => ({
  id,
  course_id: 7,
  name: `Assignment ${id}`,
  due_at: due,
  html_url: `${ORIGIN}/courses/7/assignments/${id}`,
  points_possible: 10,
  submission: { workflow_state: 'unsubmitted', submitted_at: null },
  ...extra,
})
const course = { id: 7, name: 'Research Methods', course_code: 'EDU 701' }

describe('planning a sync', () => {
  const today = toDay(new Date())
  it('brings in upcoming work as all-day tasks, and skips what is done, too old, or undated', () => {
    const plan = planSync({
      origin: ORIGIN,
      courses: [course],
      assignments: [
        assignment(1, dueIn(2)),
        assignment(2, dueIn(3), { submission: { workflow_state: 'submitted', submitted_at: 'x' } }),
        assignment(3, dueIn(-30)),
        assignment(4, null),
        assignment(5, dueIn(-3)),
      ],
      existing: [],
      today,
    })
    expect(plan.create.map((c) => c.title)).toEqual(['EDU 701: Assignment 1', 'EDU 701: Assignment 5'])
    expect(plan.create[0]).toMatchObject({ date: addDays(today, 2), canvas: { dueTime: '23:59', course: 'Research Methods', autoDone: false } })
    expect(plan.create[0]!.details).toContain('10 points')
    expect([plan.skipped, plan.noDueDate]).toEqual([2, 1])
  })
})

describe('syncing', () => {
  /** A pretend Canvas behind the real pass-through, with two pages of assignments. */
  let assignments: CanvasAssignment[] = []
  const canvas = async (url: string | URL | Request) => {
    const u = new URL(String(url))
    if (u.pathname === '/api/v1/users/self/profile') return json({ id: 1, name: 'Test Student' })
    if (u.pathname === '/api/v1/courses') return json([course, { id: 8, name: 'Closed', course_code: 'X' }])
    if (u.pathname === '/api/v1/courses/8/assignments') return json({ errors: [] }, {}, 403)
    const page = u.searchParams.get('page') ?? '1'
    const half = Math.ceil(assignments.length / 2)
    return page === '1'
      ? json(assignments.slice(0, half), { link: `<${ORIGIN}/api/v1/courses/7/assignments?page=2>; rel="next"` })
      : json(assignments.slice(half))
  }
  const app: typeof fetch = async (url, init) => {
    const answer = await canvasProxy(
      { method: 'GET', path: String(url).slice(PROXY_PATH.length), headers: { ...(init?.headers as Record<string, string>), 'sec-fetch-site': 'same-origin' } },
      canvas as typeof fetch,
    )
    return new Response(answer.body, { status: answer.status, headers: answer.headers })
  }

  beforeEach(async () => {
    await db.delete()
    await db.open()
    assignments = [assignment(1, dueIn(1)), assignment(2, dueIn(4)), assignment(3, dueIn(6))]
  })

  it('checks the address and token before saving', async () => {
    expect(await connectCanvas('http://school.instructure.com', TOKEN, app)).toMatch(/Canvas address/)
    expect(await connectCanvas('school.instructure.com', 'short', app)).toMatch(/access token/)
    const refused: typeof fetch = async () => json({ errors: [] }, {}, 401)
    expect(await connectCanvas(ORIGIN, TOKEN, refused)).toMatch(/didn't accept the access token/)
    expect(await db.canvas.count()).toBe(0)
    expect(await connectCanvas('school.instructure.com/courses', TOKEN, app)).toBeNull()
    expect((await db.canvas.get('settings'))?.origin).toBe(ORIGIN)
  })

  it('adds, updates and ticks, once, and keeps what the user threw away', async () => {
    await connectCanvas(ORIGIN, TOKEN, app)
    const paid: string[] = []
    const stop = on('task:completed', (e) => paid.push(e.title))

    const first = await syncCanvas(app)
    expect(first).toMatchObject({ ok: true, courses: 2, added: 3, closedCourses: 1 })
    expect(await db.items.count()).toBe(3)

    // Moved, submitted, and one thrown away by the user.
    const items = await db.items.toArray()
    const third = items.find((i) => i.title.endsWith('3'))!
    await db.items.update(third.id, { trashedAt: Date.now() })
    assignments[0] = { ...assignments[0]!, due_at: dueIn(2) }
    assignments[1] = { ...assignments[1]!, submission: { workflow_state: 'graded', submitted_at: 'x' } }

    const second = await syncCanvas(app)
    expect(second).toMatchObject({ ok: true, added: 0, updated: 1, ticked: 1 })
    expect(paid).toEqual(['EDU 701: Assignment 2'])
    expect((await db.items.get(third.id))?.trashedAt).not.toBeNull()
    expect((await db.items.toArray()).find((i) => i.title.endsWith('1'))?.date).toBe(addDays(toDay(new Date()), 2))

    // Unticked by hand: the next sync leaves it alone.
    await db.completions.clear()
    expect(await syncCanvas(app)).toMatchObject({ added: 0, updated: 0, ticked: 0 })
    expect(paid).toHaveLength(1)
    stop()
  })

  it('reports a bad token in plain words and keeps it in the last report', async () => {
    await connectCanvas(ORIGIN, TOKEN, app)
    const refused: typeof fetch = async () => json({ errors: [{ message: 'Invalid access token.' }] }, {}, 401)
    const report = await syncCanvas(refused)
    expect(report.ok).toBe(false)
    expect(report.error).toMatch(/didn't accept the access token/)
    expect((await db.canvas.get('settings'))?.lastReport?.ok).toBe(false)
  })

  it('says when there is no pass-through, as on a static host', async () => {
    await connectCanvas(ORIGIN, TOKEN, app)
    const staticHost: typeof fetch = async () => new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } })
    expect((await syncCanvas(staticHost)).error).toMatch(/npm run dev/)
  })

  it('forgetting keeps the assignments already brought in', async () => {
    await connectCanvas(ORIGIN, TOKEN, app)
    await syncCanvas(app)
    await forgetCanvas()
    expect(await db.canvas.count()).toBe(0)
    expect(await db.items.count()).toBe(3)
  })
})

describe('the calendar feed', () => {
  const FEED_PATH = '/feeds/calendars/user_AbC123xyz.ics'
  const stamp = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const feed = () =>
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'UID:event-assignment-11',
      `DTSTART:${stamp(dueIn(1))}`,
      'SUMMARY:Literature review\\, part 1 [EDU 701]',
      'URL:https://school.instructure.com/courses/7/assign',
      ' ments/11',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:event-assignment-override-55',
      'DTSTART;VALUE=DATE:' + addDays(toDay(new Date()), 3).replace(/-/g, ''),
      'SUMMARY:Field notes [EDU 702]',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:event-assignment-12',
      'DTSTART;TZID="America/Chicago":20300115T235900',
      'SUMMARY:Far future [EDU 701]',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:event-calendar-event-9',
      `DTSTART:${stamp(dueIn(1))}`,
      'SUMMARY:Office hours [EDU 701]',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:event-assignment-13',
      'SUMMARY:No date [EDU 701]',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')

  it('reads assignments, folded lines, escapes, all-day dates and time zones, and skips other events', async () => {
    const { parseIcs, feedAssignments } = await import('./feed')
    const { courses, assignments } = feedAssignments(parseIcs(feed()))
    expect(courses.map((c) => c.name)).toEqual(['EDU 701', 'EDU 702'])
    expect(assignments.map((a) => [a.id, a.name])).toEqual([
      [11, 'Literature review, part 1'],
      ['override-55', 'Field notes'],
      [12, 'Far future'],
      [13, 'No date'],
    ])
    expect(assignments[0]!.html_url).toBe('https://school.instructure.com/courses/7/assignments/11')
    expect(assignments[1]).toMatchObject({ due_at: null, due_day: addDays(toDay(new Date()), 3) })
    // 11:59 PM in Chicago (UTC-6 in January) is 05:59 the next day in UTC.
    expect(assignments[2]!.due_at).toBe('2030-01-16T05:59:00.000Z')
  })

  it('passes through without a token, and only for feed addresses', async () => {
    const asked: RequestInit[] = []
    const fetchFeed = async (_: unknown, init?: RequestInit) => {
      asked.push(init!)
      return new Response('BEGIN:VCALENDAR', { headers: { 'content-type': 'text/calendar' } })
    }
    const request = { method: 'GET', path: FEED_PATH, headers: { 'sec-fetch-site': 'same-origin', 'x-canvas-base': ORIGIN } }
    expect((await canvasProxy(request, fetchFeed as typeof fetch)).status).toBe(200)
    expect(asked[0]!.headers).toEqual({ accept: 'text/calendar' })
    for (const path of [`${FEED_PATH}?x=1`, '/feeds/other/user_1.ics', '/feeds/calendars/../x.ics'])
      expect((await canvasProxy({ ...request, path }, fetchFeed as typeof fetch)).status).toBe(400)
  })

  describe('syncing', () => {
    const app = (body: () => string, status = 200): typeof fetch =>
      (async (url: string, init?: RequestInit) => {
        const answer = await canvasProxy(
          { method: 'GET', path: String(url).slice(PROXY_PATH.length), headers: { ...(init?.headers as Record<string, string>), 'sec-fetch-site': 'same-origin' } },
          (async () => new Response(body(), { status, headers: { 'content-type': 'text/calendar' } })) as typeof fetch,
        )
        return new Response(answer.body, { status: answer.status, headers: answer.headers })
      }) as typeof fetch

    beforeEach(async () => {
      await db.delete()
      await db.open()
    })

    it('checks the address, then brings assignments in without ever ticking them', async () => {
      const { connectCanvasFeed } = await import('./repo')
      expect(await connectCanvasFeed('https://school.instructure.com/courses/7', app(feed))).toMatch(/Calendar Feed address/)
      expect(await connectCanvasFeed(`${ORIGIN}${FEED_PATH}`, app(() => 'Not found', 404))).toMatch(/doesn't know that feed/)
      expect(await db.canvas.count()).toBe(0)
      expect(await connectCanvasFeed(`${ORIGIN}${FEED_PATH}`, app(feed))).toBeNull()
      expect(await db.canvas.get('settings')).toMatchObject({ mode: 'feed', token: '', feedPath: FEED_PATH })

      const report = await syncCanvas(app(feed))
      expect(report).toMatchObject({ ok: true, courses: 2, added: 3, noDueDate: 1, ticked: 0 })
      const items = await db.items.toArray()
      expect(items.find((i) => i.title === 'EDU 702: Field notes')?.canvas).toMatchObject({ dueTime: null, key: `${ORIGIN}#override-55` })
      expect(items.find((i) => i.title.includes('Literature'))?.canvas?.key).toBe(`${ORIGIN}#11`)
      expect(await syncCanvas(app(feed))).toMatchObject({ added: 0, updated: 0 })
    })
  })
})
