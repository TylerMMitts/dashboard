/**
 * The Canvas pass-through, run by Vite's dev and preview servers (vite.config.ts) and by the Cloudflare Worker (worker.ts). Browsers can't call Canvas's API from
 * another site (CORS), so the page asks us and we ask Canvas. Plain functions over plain objects, so it can be tested.
 *
 * Rules: GET only; only /api/v1/ paths (with a token) or a calendar feed (/feeds/calendars/….ics, whose secret is in the
 * address); only to the https Canvas address the page names; only from our own pages. Tokens and feed addresses pass
 * through untouched and are never stored or logged.
 */

export const PROXY_PATH = '/canvas-proxy'

export interface ProxyRequest {
  method: string
  /** The part after PROXY_PATH, with its query: "/api/v1/courses?per_page=100". */
  path: string
  headers: Record<string, string | string[] | undefined>
}

export interface ProxyResponse {
  status: number
  headers: Record<string, string>
  body: string
}

const reply = (status: number, message: string): ProxyResponse => ({
  status,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ proxyError: message }),
})

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

/** The Canvas origin ("https://school.instructure.com"), or null if it isn't a plain https address. */
export function canvasOrigin(text: string): string | null {
  try {
    const url = new URL(text.trim())
    if (url.protocol !== 'https:' || url.username || url.password) return null
    return url.origin
  } catch {
    return null
  }
}

/** A Canvas calendar feed: "/feeds/calendars/user_AbC123.ics". */
export const isFeedPath = (path: string) => /^\/feeds\/calendars\/[\w-]+\.ics$/.test(path)

/** On our own servers: browsers always send this, and a page on another site would say "cross-site" and is refused. */
export const sameSite = (headers: ProxyRequest['headers']) => one(headers['sec-fetch-site']) === 'same-origin'

/**
 * `admit` decides who may use it: our own pages on the dev server, the app's address and key on the Worker (worker.ts).
 * The rest of the rules are the same everywhere.
 */
export async function canvasProxy(
  request: ProxyRequest,
  fetchImpl: typeof fetch = fetch,
  admit: (headers: ProxyRequest['headers']) => boolean = sameSite,
): Promise<ProxyResponse> {
  if (request.method !== 'GET') return reply(405, 'Only reading from Canvas is allowed.')
  if (!admit(request.headers)) return reply(403, 'Only this app may use the Canvas pass-through.')
  const origin = canvasOrigin(one(request.headers['x-canvas-base']) ?? '')
  if (!origin) return reply(400, 'The Canvas address must start with https://.')
  const path = request.path
  const feed = isFeedPath(path)
  if ((!feed && !/^\/api\/v1\/[\w\-/.]*(\?[^#]*)?$/.test(path)) || path.includes('..')) return reply(400, 'That is not a Canvas API address.')
  const auth = one(request.headers['authorization'])
  if (!feed && !auth?.startsWith('Bearer ')) return reply(401, 'No access token was sent.')

  let upstream: Response
  try {
    upstream = await fetchImpl(origin + path, {
      // A feed needs no token, so none is sent with it.
      headers: feed ? { accept: 'text/calendar' } : { authorization: auth!, accept: 'application/json' },
      // A redirect usually means a login page; never follow it anywhere with the token.
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000),
    })
  } catch (error) {
    const timedOut = (error as Error)?.name === 'TimeoutError'
    return reply(502, timedOut ? 'Canvas took too long to answer.' : `Couldn't reach ${new URL(origin).hostname}.`)
  }
  if (upstream.status >= 300 && upstream.status < 400) return reply(502, 'Canvas sent a redirect instead of data. Check the address.')

  const headers: Record<string, string> = { 'content-type': upstream.headers.get('content-type') ?? 'application/json' }
  // Canvas pages long lists with a Link header; the page needs it to ask for the next page.
  const link = upstream.headers.get('link')
  if (link) headers['x-canvas-link'] = link
  return { status: upstream.status, headers, body: await upstream.text() }
}
