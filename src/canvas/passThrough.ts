import { CanvasError } from './api'
import { PROXY_PATH } from './proxy'

/**
 * The user's own Cloudflare Worker (worker.ts), for when there's no computer running the app: an installed copy on a
 * tablet, or one on a static host. Kept in this browser only (localStorage), never in backups. With none set, Canvas
 * requests go to the app's own server, as before.
 */

export interface PassThrough {
  /** "https://paper-trail-canvas.someone.workers.dev", no trailing slash. */
  url: string
  /** The secret the Worker checks (PASS_KEY). */
  key: string
}

const STORE = 'paper-trail:canvas-pass-through'

export function passThrough(): PassThrough | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as PassThrough | null
    return saved?.url && saved.key ? saved : null
  } catch {
    return null
  }
}

export function savePassThrough(value: PassThrough | null): void {
  if (value) localStorage.setItem(STORE, JSON.stringify(value))
  else localStorage.removeItem(STORE)
}

/** The Worker's address, cleaned, or null if it isn't one. https only, except a Worker run on this computer for testing. */
export function passThroughUrl(text: string): string | null {
  try {
    const url = new URL(text.trim())
    const local = url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
    if ((url.protocol !== 'https:' && !local) || url.username || url.password || url.search || url.hash) return null
    return url.origin + url.pathname.replace(/\/+$/, '')
  } catch {
    return null
  }
}

/** A long random key to paste into Cloudflare as PASS_KEY. */
export function newPassKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Asks the Worker whether the address and key work. Returns a problem to show, or null when they do. */
export async function checkPassThrough(via: PassThrough, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  let response: Response
  try {
    response = await fetchImpl(via.url + '/check', { headers: { 'x-pass-key': via.key }, cache: 'no-store' })
  } catch {
    return `Couldn't reach ${new URL(via.url).hostname}. Check the address, and that this app's address is in APP_ORIGIN.`
  }
  const body = (await response.json().catch(() => null)) as { ok?: boolean; proxyError?: string } | null
  if (response.ok && body?.ok) return null
  return body?.proxyError ?? "That address didn't answer like a Paper Trail pass-through. Check it, and that the Worker's code was pasted in."
}

/** Sends Canvas requests to the Worker, with its key, when one is set; otherwise leaves them as they are. */
export function route(fetchImpl: typeof fetch, via: PassThrough | null = passThrough()): typeof fetch {
  if (!via) return fetchImpl
  return async (input, init) => {
    if (typeof input !== 'string' || !input.startsWith(PROXY_PATH + '/')) return fetchImpl(input, init)
    try {
      return await fetchImpl(via.url + input.slice(PROXY_PATH.length), {
        ...init,
        headers: { ...(init?.headers as Record<string, string>), 'x-pass-key': via.key },
      })
    } catch {
      throw new CanvasError(`Couldn't reach your pass-through at ${new URL(via.url).hostname}. Check that you're online and that its address is right.`, true)
    }
  }
}
