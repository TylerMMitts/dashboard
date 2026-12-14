import type { Note } from './types'

/** Notes containing every word of the query, in the title or body, in any order. */
export function searchNotes(notes: Note[], query: string): Note[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return notes
  return notes.filter((note) => {
    const text = `${note.title}\n${note.body}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

/** One line of the body for the list: around the first match when searching, else the beginning. */
export function snippet(body: string, query: string, length = 70): string {
  const text = body.replace(/\s+/g, ' ').trim()
  const word = query.toLowerCase().split(/\s+/).find(Boolean)
  const match = word ? text.toLowerCase().indexOf(word) : -1
  const start = Math.max(0, match - 20)
  return (start > 0 ? '…' : '') + text.slice(start, start + length) + (start + length < text.length ? '…' : '')
}
