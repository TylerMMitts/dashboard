import { canvasOrigin, canvasProxy, sameSite } from './proxy'

/**
 * The Canvas pass-through as a Vercel function, so a copy of the app hosted on Vercel can sync with no computer and no
 * Cloudflare Worker. vercel.json sends /canvas-proxy/… here (as ?__path=…), on the same address as the app, so the page
 * needs no setting. `npm run build:vercel` writes api/canvas-proxy.js from this file.
 *
 * Same rules as everywhere (proxy.ts): our own pages only (same-site browser requests), GET, Canvas API or feed paths.
 * On a public address it also needs CANVAS_ORIGIN, your school's Canvas address, and talks to no other Canvas.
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
  const rest = params.toString()
  const path = own ? own[1]! : rewritten !== null ? '/' + rewritten.replace(/^\/+/, '') : null
  return path === null ? null : path + (rest ? `?${rest}` : '')
}

export async function handleVercel(request: Request, env: VercelEnv, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const school = canvasOrigin(env.CANVAS_ORIGIN ?? '')
  if (!school) return json(500, "Canvas sync isn't set up on this host: add CANVAS_ORIGIN (your school's Canvas address) in Vercel.")
  if (canvasOrigin(request.headers.get('x-canvas-base') ?? '') !== school) return json(403, `This pass-through only talks to ${school}.`)
  const path = askedPath(new URL(request.url))
  if (!path) return json(400, 'That is not a Canvas API address.')
  const answer = await canvasProxy(
    { method: request.method, path, headers: Object.fromEntries(request.headers) },
    fetchImpl,
    sameSite,
  )
  return new Response(answer.body, { status: answer.status, headers: { ...answer.headers, 'cache-control': 'no-store' } })
}
