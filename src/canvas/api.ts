import { canvasOrigin, PROXY_PATH } from './proxy'
import type { CanvasAssignment, CanvasCourse } from './types'

/** A problem to show the user, already in plain words. */
export class CanvasError extends Error {
  /** True when nothing else will work either (bad token, no pass-through), so a sync stops at once. */
  constructor(
    message: string,
    readonly fatal = false,
  ) {
    super(message)
  }
}

/** The most pages read for one list, as a guard against a loop. Canvas gives up to 100 rows a page. */
const MAX_PAGES = 30

/** Every row of a Canvas list, following its "next" links. Everything goes through our pass-through (proxy.ts). */
export async function getAll<T>(origin: string, token: string, path: string, fetchImpl: typeof fetch = fetch, single = false): Promise<T[]> {
  const rows: T[] = []
  let next: string | null = path
  for (let page = 0; next && page < MAX_PAGES; page++) {
    let response: Response
    try {
      response = await fetchImpl(PROXY_PATH + next, { headers: { 'x-canvas-base': origin, authorization: `Bearer ${token}` }, cache: 'no-store' })
    } catch {
      throw new CanvasError("Couldn't reach the app's Canvas pass-through. Is `npm run dev` still running?", true)
    }
    const body = await readJson(response)
    if (!response.ok) throw new CanvasError(problem(response.status, body), response.status === 401 || response.status === 429 || response.status >= 500)
    if (single) return [body as T]
    if (!Array.isArray(body)) throw new CanvasError('Canvas answered with something unexpected. Check the Canvas address.')
    rows.push(...(body as T[]))
    next = nextPage(response.headers.get('x-canvas-link'), origin)
  }
  return rows
}

async function readJson(response: Response): Promise<unknown> {
  if (!(response.headers.get('content-type') ?? '').includes('json')) {
    // Static hosting answers with the app's own page or a 404: there's no pass-through there.
    throw new CanvasError('Canvas sync needs the app to be run with `npm run dev` or `npm run preview`, which pass requests on to Canvas.', true)
  }
  try {
    return await response.json()
  } catch {
    throw new CanvasError('Canvas answered with something unexpected. Check the Canvas address.')
  }
}

function problem(status: number, body: unknown): string {
  const own = (body as { proxyError?: string } | null)?.proxyError
  if (own) return own
  if (status === 401) return "Canvas didn't accept the access token. It may be mistyped, expired or deleted; make a new one in Canvas under Account → Settings."
  if (status === 403) return "Canvas refused. Your school may not allow access tokens, or this account can't see that."
  if (status === 404) return "Canvas couldn't find that. Check the Canvas address."
  if (status === 429) return 'Canvas says too many requests. Wait a minute and try again.'
  if (status >= 500) return `Canvas had a problem (error ${status}). Try again later.`
  return `Canvas answered with error ${status}.`
}

/** The path and query of the rel="next" link, only if it points at the same Canvas. */
export function nextPage(link: string | null, origin: string): string | null {
  const match = link?.split(',').find((part) => /rel="next"/.test(part))?.match(/<([^>]+)>/)
  if (!match) return null
  try {
    const url = new URL(match[1]!)
    return url.origin === origin && url.pathname.startsWith('/api/v1/') ? url.pathname + url.search : null
  } catch {
    return null
  }
}

/** Active courses and all their assignments. A course that won't show its assignments is counted, not fatal. */
export async function fetchAssignments(
  origin: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ courses: CanvasCourse[]; assignments: CanvasAssignment[]; closedCourses: number }> {
  if (!canvasOrigin(origin)) throw new CanvasError('The Canvas address must start with https://.')
  const courses = (await getAll<CanvasCourse>(origin, token, '/api/v1/courses?enrollment_state=active&per_page=100', fetchImpl)).filter(
    (c) => c && typeof c.id === 'number',
  )
  const assignments: CanvasAssignment[] = []
  let closedCourses = 0
  for (const course of courses) {
    try {
      const rows = await getAll<CanvasAssignment>(origin, token, `/api/v1/courses/${course.id}/assignments?include[]=submission&per_page=100`, fetchImpl)
      assignments.push(...rows.map((a) => ({ ...a, course_id: course.id })))
    } catch (error) {
      if (!(error instanceof CanvasError) || error.fatal) throw error
      closedCourses++
    }
  }
  return { courses, assignments, closedCourses }
}
