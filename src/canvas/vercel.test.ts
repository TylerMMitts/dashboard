import { describe, expect, it } from 'vitest'
import { allowedSchool, askedPath, handleVercel } from './vercel'

const env = { CANVAS_ORIGIN: 'https://canvas.own-domain.edu, https://other.example.edu' }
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
    // Vercel copies the rewrite's named piece into the query too.
    expect(askedPath(new URL('https://x.example/api/canvas-proxy?__path=feeds/calendars/user_a.ics&__path=feeds/calendars/user_a.ics'))).toBe(
      '/feeds/calendars/user_a.ics',
    )
    expect(askedPath(new URL('https://x.example/api/canvas-proxy?__path=feeds/calendars/user_a.ics&path=feeds/calendars/user_a.ics'))).toBe(
      '/feeds/calendars/user_a.ics',
    )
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

  it('allows any instructure.com school, plus the ones listed in CANVAS_ORIGIN', () => {
    expect(allowedSchool('https://school.instructure.com', {})).toBe(true)
    expect(allowedSchool('https://a.b.instructure.com', {})).toBe(true)
    expect(allowedSchool('https://instructure.com', {})).toBe(false)
    expect(allowedSchool('https://instructure.com.evil.example', {})).toBe(false)
    expect(allowedSchool('https://evil-instructure.com', {})).toBe(false)
    expect(allowedSchool('https://school.instructure.com:8443', {})).toBe(false)
    expect(allowedSchool('https://canvas.own-domain.edu', {})).toBe(false)
    expect(allowedSchool('https://canvas.own-domain.edu', env)).toBe(true)
    expect(allowedSchool('https://other.example.edu', env)).toBe(true)
    expect(allowedSchool('https://third.example.edu', env)).toBe(false)
  })

  it('works with no settings for an instructure.com school', async () => {
    const canvas = (async () => new Response('BEGIN:VCALENDAR')) as unknown as typeof fetch
    expect((await handleVercel(ask('/api/canvas-proxy?__path=feeds/calendars/user_a.ics'), {}, canvas)).status).toBe(200)
  })

  it('refuses other sites, other pages, and paths that are not Canvas', async () => {
    const never = (() => {
      throw new Error('should not reach Canvas')
    }) as unknown as typeof fetch
    const feed = '/api/canvas-proxy?__path=feeds/calendars/user_a.ics'
    expect((await handleVercel(ask(feed, { 'x-canvas-base': 'https://not-canvas.example.com' }), env, never)).status).toBe(403)
    expect((await handleVercel(ask(feed, { 'x-canvas-base': 'http://school.instructure.com' }), env, never)).status).toBe(400)
    expect((await handleVercel(ask(feed, { 'sec-fetch-site': 'cross-site' }), env, never)).status).toBe(403)
    expect((await handleVercel(ask('/api/canvas-proxy?__path=somewhere/else'), env, never)).status).toBe(400)
  })
})
