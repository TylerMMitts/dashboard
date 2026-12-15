import { describe, expect, it } from 'vitest'
import { route } from './passThrough'
import { handle } from './worker'

const KEY = 'k'.repeat(32)
const env = { PASS_KEY: KEY, APP_ORIGIN: 'https://app.example', CANVAS_ORIGIN: 'https://school.instructure.com' }
const ask = (path: string, headers: Record<string, string> = {}, method = 'GET') =>
  new Request('https://pass.example.workers.dev' + path, {
    method,
    headers: { origin: 'https://app.example', 'x-pass-key': KEY, 'x-canvas-base': 'https://school.instructure.com', ...headers },
  })

describe('the Cloudflare Worker pass-through', () => {
  it('passes a feed through to the right Canvas, with CORS for the app', async () => {
    const calls: string[] = []
    const canvas = (async (url: string) => {
      calls.push(url)
      return new Response('BEGIN:VCALENDAR', { headers: { 'content-type': 'text/calendar' } })
    }) as typeof fetch
    const answer = await handle(ask('/feeds/calendars/user_abc.ics'), env, canvas)
    expect(answer.status).toBe(200)
    expect(await answer.text()).toBe('BEGIN:VCALENDAR')
    expect(answer.headers.get('access-control-allow-origin')).toBe('https://app.example')
    expect(calls).toEqual(['https://school.instructure.com/feeds/calendars/user_abc.ics'])
  })

  it('answers the preflight, and refuses other sites, wrong keys, other schools and other paths', async () => {
    const never = (() => {
      throw new Error('should not reach Canvas')
    }) as unknown as typeof fetch
    expect((await handle(ask('/api/v1/courses', {}, 'OPTIONS'), env, never)).status).toBe(204)
    expect(await (await handle(ask('/check'), env, never)).json()).toEqual({ ok: true, canvas: env.CANVAS_ORIGIN })
    expect((await handle(ask('/check', { 'x-pass-key': 'wrong' }), env, never)).status).toBe(403)
    expect((await handle(ask('/api/v1/courses', { origin: 'https://evil.example' }), env, never)).status).toBe(403)
    expect((await handle(ask('/api/v1/courses', { 'x-pass-key': 'wrong' }), env, never)).status).toBe(403)
    expect((await handle(ask('/api/v1/courses', { 'x-canvas-base': 'https://other.instructure.com' }), env, never)).status).toBe(403)
    expect((await handle(ask('/somewhere/else'), env, never)).status).toBe(400)
    expect((await handle(ask('/api/v1/courses'), { ...env, PASS_KEY: '' }, never)).status).toBe(500)
  })
})

describe('routing the app to a Worker', () => {
  it('sends pass-through requests to the Worker with the key, and leaves the rest alone', async () => {
    const seen: [string, Record<string, string>][] = []
    const spy = (async (url: string, init?: RequestInit) => {
      seen.push([url, (init?.headers ?? {}) as Record<string, string>])
      return new Response('{}')
    }) as typeof fetch
    const routed = route(spy, { url: 'https://pass.example.workers.dev', key: KEY })
    await routed('/canvas-proxy/api/v1/courses?per_page=100', { headers: { 'x-canvas-base': 'https://school.instructure.com' } })
    await routed('/other')
    expect(seen[0]).toEqual(['https://pass.example.workers.dev/api/v1/courses?per_page=100', { 'x-canvas-base': 'https://school.instructure.com', 'x-pass-key': KEY }])
    expect(seen[1]![0]).toBe('/other')
  })
})
