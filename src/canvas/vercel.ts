import { canvasOrigin, canvasProxy, sameSite } from './proxy'

/**
 * The Canvas pass-through as a Vercel function, so a copy of the app hosted on Vercel can sync with no computer and no
 * Cloudflare Worker. vercel.json sends /canvas-proxy/… here (as ?__path=…), on the same address as the app, so the page
 * needs no setting. `npm run build:vercel` writes api/canvas-proxy.js from this file.
 *
 * Same rules as everywhere (proxy.ts): our own pages only (same-site browser requests), GET, Canvas API or feed paths.
 * Because anyone can reach a public address, it talks only to Canvas: any school on instructure.com (where most schools'
 * Canvas lives), plus any addresses in CANVAS_ORIGIN (optional, comma-separated) for schools with their own domain.
 */

export interface VercelEnv {
  CANVAS_ORIGIN?: string
}

const json = (status: number, message: string) =>
  new Response(JSON.stringify({ proxyError: message }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

/** The Canvas path and query the page asked for, from either the original or the rewritten address. */
export function askedPath(url: URL): string | null {
  const own = url.pathname.match(/^\/canvas-proxy(\/.*)$/)
  const params = new URLSearchParams(url.search)
  const rewritten = params.get('__path')
  params.delete('__path')
  // Vercel also copies a rewrite's named piece into the query; an older vercel.json named it "path".
  if (rewritten !== null && params.get('path') === rewritten) params.delete('path')
  const rest = params.toString()
  const path = own ? own[1]! : rewritten !== null ? '/' + rewritten.replace(/^\/+/, '') : null
  return path === null ? null : path + (rest ? `?${rest}` : '')
}

/** Whether the pass-through may talk to this Canvas origin: https on port 443 at *.instructure.com, or one listed in CANVAS_ORIGIN. */
export function allowedSchool(origin: string, env: VercelEnv): boolean {
  const url = new URL(origin)
  if (url.protocol === 'https:' && !url.port && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.instructure\.com$/.test(url.hostname)) return true
  const listed = (env.CANVAS_ORIGIN ?? '').split(',').map((text) => canvasOrigin(text))
  return listed.includes(origin)
}

export async function handleVercel(request: Request, env: VercelEnv, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const school = canvasOrigin(request.headers.get('x-canvas-base') ?? '')
  if (!school) return json(400, 'The Canvas address must start with https://.')
  if (!allowedSchool(school, env))
    return json(403, `This pass-through only talks to Canvas sites on instructure.com. To use ${new URL(school).hostname}, add it to CANVAS_ORIGIN in Vercel.`)
  const path = askedPath(new URL(request.url))
  if (!path) return json(400, 'That is not a Canvas API address.')
  const answer = await canvasProxy(
    { method: request.method, path, headers: Object.fromEntries(request.headers) },
    fetchImpl,
    sameSite,
  )
  return new Response(answer.body, { status: answer.status, headers: { ...answer.headers, 'cache-control': 'no-store' } })
}
