import { describe, expect, it } from 'vitest'
import { askedPath, handleVercel } from './vercel'

const env = { CANVAS_ORIGIN: 'https://school.instructure.com' }
const ask = (url: string, headers: Record<string, string> = {}) =>
  new Request('https://paper.example.com' + url, {
    headers: { 'sec-fetch-site': 'same-origin', 'x-canvas-base': 'https://school.instructure.com', ...headers },
  })

describe('the Vercel pass-through', () => {
  it('reads the Canvas path from the rewritten or the original address, keeping its query', () => {
    expect(askedPath(new URL('https://x.example/api/canvas-proxy?__path=api/v1/courses&per_page=100&include[]=x'))).toBe(
      '/api/v1/courses?per_page=100&include%5B%5D=x',
    )
    expect(askedPath(new URL('https://x.example/canvas-proxy/feeds/calendars/user_a.ics'))).toBe('/feeds/calendars/user_a.ics')
    expect(askedPath(new URL('https://x.example/api/canvas-proxy'))).toBeNull()
  })

  it('passes a feed through to the school', async () => {
    const calls: string[] = []
    const canvas = (async (url: string) => {
      calls.push(url)
      return new Response('BEGIN:VCALENDAR', { headers: { 'content-type': 'text/calendar' } })
    }) as typeof fetch
    const answer = await handleVercel(ask('/api/canvas-proxy?__path=feeds/calendars/user_a.ics'), env, canvas)
    expect(answer.status).toBe(200)
    expect(await answer.text()).toBe('BEGIN:VCALENDAR')
    expect(calls).toEqual(['https://school.instructure.com/feeds/calendars/user_a.ics'])
  })

  it('refuses without CANVAS_ORIGIN, for other schools, from other sites, and for other paths', async () => {
    const never = (() => {
      throw new Error('should not reach Canvas')
    }) as unknown as typeof fetch
    const feed = '/api/canvas-proxy?__path=feeds/calendars/user_a.ics'
    expect((await handleVercel(ask(feed), {}, never)).status).toBe(500)
    expect((await handleVercel(ask(feed, { 'x-canvas-base': 'https://other.instructure.com' }), env, never)).status).toBe(403)
    expect((await handleVercel(ask(feed, { 'sec-fetch-site': 'cross-site' }), env, never)).status).toBe(403)
    expect((await handleVercel(ask('/api/canvas-proxy?__path=somewhere/else'), env, never)).status).toBe(400)
  })
})
