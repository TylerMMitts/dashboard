import { canvasProxy, canvasOrigin } from './proxy'

/**
 * The Canvas pass-through as a Cloudflare Worker, for using the app with no computer running it (DECISIONS,
 * INTEGRATIONS). `npm run build:worker` turns this file into dist-worker/canvas-worker.js, which is pasted into
 * Cloudflare. Same rules as the dev server's pass-through (proxy.ts), plus:
 *
 * - PASS_KEY (required): a secret every request must carry in x-pass-key. Without it, nothing is let through.
 * - APP_ORIGIN (optional, recommended): the app's address(es), comma-separated; other sites are refused.
 * - CANVAS_ORIGIN (optional): your school's Canvas address; requests for any other Canvas are refused.
 *
 * It stores nothing and logs nothing. Tokens and feed addresses pass through untouched.
 */

export interface Env {
  PASS_KEY?: string
  APP_ORIGIN?: string
  CANVAS_ORIGIN?: string
}

const json = (status: number, message: string, headers: Record<string, string>) =>
  new Response(JSON.stringify({ proxyError: message }), { status, headers: { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store' } })

/** Compares without stopping at the first difference, so timing says nothing about the key. */
function sameKey(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** CORS headers for the page asking, or null if its address isn't allowed. */
function corsFor(request: Request, env: Env): Record<string, string> | null {
  const origin = request.headers.get('origin')
  const allowed = (env.APP_ORIGIN ?? '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  if (!origin || (allowed.length > 0 && !allowed.includes(origin))) return null
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET',
    'access-control-allow-headers': 'authorization, x-canvas-base, x-pass-key',
    'access-control-expose-headers': 'x-canvas-link',
    'access-control-max-age': '600',
    vary: 'origin',
  }
}

export async function handle(request: Request, env: Env, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const cors = corsFor(request, env)
  if (!cors) return json(403, 'Only your Paper Trail app may use this pass-through. Check APP_ORIGIN in Cloudflare.', {})
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  if (!env.PASS_KEY || env.PASS_KEY.length < 16) return json(500, 'The pass-through has no PASS_KEY yet. Add one in Cloudflare (at least 16 characters).', cors)
  if (!sameKey(request.headers.get('x-pass-key') ?? '', env.PASS_KEY)) return json(403, "The pass-through key doesn't match. Copy it again into the app.", cors)
  const url = new URL(request.url)
  // The app's "Check it" button: the address and key work.
  if (url.pathname === '/check') {
    return new Response(JSON.stringify({ ok: true, canvas: env.CANVAS_ORIGIN ?? null }), { headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } })
  }
  if (env.CANVAS_ORIGIN) {
    const asked = canvasOrigin(request.headers.get('x-canvas-base') ?? '')
    if (asked !== canvasOrigin(env.CANVAS_ORIGIN)) return json(403, `This pass-through only talks to ${env.CANVAS_ORIGIN}.`, cors)
  }
  const answer = await canvasProxy(
    { method: request.method, path: url.pathname + url.search, headers: Object.fromEntries(request.headers) },
    fetchImpl,
    // Already checked above: the app's address and the key.
    () => true,
  )
  return new Response(answer.body, { status: answer.status, headers: { ...answer.headers, ...cors, 'cache-control': 'no-store' } })
}

export default {
  fetch: (request: Request, env: Env) =>
    handle(request, env).catch(() => json(500, 'The pass-through failed.', corsFor(request, env) ?? {})),
}
