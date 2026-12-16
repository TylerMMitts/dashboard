import { handleVercel } from './vercel'

// The file Vercel runs (built into api/canvas-proxy.js). Settings come from Vercel's environment variables.
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {}

export function GET(request: Request): Promise<Response> {
  return handleVercel(request, { CANVAS_ORIGIN: env.CANVAS_ORIGIN }).catch(
    () => new Response('{"proxyError":"The pass-through failed."}', { status: 500, headers: { 'content-type': 'application/json' } }),
  )
}
