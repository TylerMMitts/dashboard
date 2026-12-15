/** The link, if it's a web address that's safe to open; '' otherwise. Blocks javascript: and the like. */
export function safeUrl(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return ''
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}
