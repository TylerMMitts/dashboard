import { parseDay } from '../calendar/dates'
import { blankFields, createItem } from '../calendar/repo'
import type { DayString, TimeString } from '../calendar/types'
import { db } from '../db/db'
import { newId } from '../db/newId'
import type { ClaudeChat, ClaudeProject, InboxItem } from './types'

/** Every write to the Claude hub. Views read with the hooks in useClaude.ts. */

export const MAX_TITLE = 120

/** "today", or a short date like "Wed, Dec 16". */
export const dayText = (date: DayString, today: DayString) =>
  date === today ? 'today' : parseDay(date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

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

/** Splits pasted text into a title (its first line), the rest, and the first link in it. */
export function readSnippet(pasted: string): { title: string; text: string; url: string } {
  const text = pasted.replace(/\r\n/g, '\n').trim()
  const link = text.match(/https?:\/\/[^\s<>"')\]]+/)?.[0] ?? ''
  const [first = '', ...rest] = text.split('\n')
  const title = (first.trim() === link ? (rest.find((l) => l.trim()) ?? link) : first).trim().slice(0, MAX_TITLE)
  return { title: title || 'Untitled', text, url: safeUrl(link) }
}

/** Changes some fields of one row. Dexie's update() can't type fields that only some kinds have. */
const change = (id: string, edit: object) => db.claudeItems.where('id').equals(id).modify((row) => void Object.assign(row, edit))

/** Pasted text often starts with the title, which is already shown; this drops that line. */
export function withoutTitle(text: string, title: string): string {
  const [first = '', ...rest] = text.trim().split('\n')
  return first.trim() === title ? rest.join('\n').trim() : text.trim()
}

// ---------- Projects and chats ----------

export async function addProject(name: string, url = '', notes = ''): Promise<string> {
  const row: ClaudeProject = { kind: 'project', id: newId(), name: name.trim().slice(0, MAX_TITLE), url: safeUrl(url), notes, createdAt: Date.now() }
  await db.claudeItems.add(row)
  return row.id
}

export async function updateProject(id: string, edit: Partial<Pick<ClaudeProject, 'name' | 'url' | 'notes'>>): Promise<void> {
  await change(id, {
    ...edit,
    ...(edit.name !== undefined && { name: edit.name.trim().slice(0, MAX_TITLE) }),
    ...(edit.url !== undefined && { url: safeUrl(edit.url) }),
  })
}

/** Deletes a project and every chat in it, for good. */
export async function deleteProject(id: string): Promise<void> {
  await db.transaction('rw', db.claudeItems, async () => {
    const chats = (await db.claudeItems.where('kind').equals('chat').toArray()) as ClaudeChat[]
    await db.claudeItems.bulkDelete([id, ...chats.filter((c) => c.projectId === id).map((c) => c.id)])
  })
}

export async function addChat(projectId: string | null, fields: Pick<ClaudeChat, 'title' | 'url' | 'snippet'>): Promise<string> {
  const title = fields.title.trim().slice(0, MAX_TITLE) || readSnippet(fields.snippet).title
  const row: ClaudeChat = { kind: 'chat', id: newId(), projectId, title, url: safeUrl(fields.url), snippet: fields.snippet, createdAt: Date.now() }
  await db.claudeItems.add(row)
  return row.id
}

export async function updateChat(id: string, edit: Partial<Pick<ClaudeChat, 'title' | 'url' | 'snippet' | 'projectId'>>): Promise<void> {
  await change(id, { ...edit, ...(edit.url !== undefined && { url: safeUrl(edit.url) }) })
}

export const deleteClaudeItem = (id: string) => db.claudeItems.delete(id)

// ---------- Inbox ----------

export async function addToInbox(fields: Pick<InboxItem, 'title' | 'text' | 'url'>): Promise<string> {
  const title = fields.title.trim().slice(0, MAX_TITLE) || readSnippet(fields.text).title
  const row: InboxItem = { kind: 'inbox', id: newId(), title, text: fields.text, url: safeUrl(fields.url), createdAt: Date.now(), doneAt: null, sentTo: null }
  await db.claudeItems.add(row)
  return row.id
}

export async function setInboxDone(id: string, done: boolean): Promise<void> {
  await change(id, { doneAt: done ? Date.now() : null })
}

// ---------- To the calendar ----------

/** What a task made from a Claude item says in its details. */
export const taskDetails = ({ text, url }: { text: string; url: string }) => [text.trim(), url && !text.includes(url) ? url : ''].filter(Boolean).join('\n\n')

/**
 * Makes a calendar task from an inbox item or a chat. An inbox item is marked as sent, and stays in the inbox until marked done.
 * Without a time it's an all-day task.
 */
export async function sendToCalendar(id: string, date: DayString, startTime: TimeString | null = null): Promise<string> {
  const item = await db.claudeItems.get(id)
  if (!item || item.kind === 'project') throw new Error('Nothing to send.')
  const text = withoutTitle(item.kind === 'chat' ? item.snippet : item.text, item.title)
  const itemId = await createItem({ ...blankFields(date, startTime), title: item.title, details: taskDetails({ text, url: item.url }) })
  if (item.kind === 'inbox') await change(id, { sentTo: { itemId, date } })
  return itemId
}
