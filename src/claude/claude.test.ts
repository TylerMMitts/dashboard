import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import {
  addChat,
  addProject,
  addToInbox,
  deleteProject,
  readSnippet,
  safeUrl,
  sendToCalendar,
  setInboxDone,
  taskDetails,
  updateProject,
} from './repo'
import type { InboxItem } from './types'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('links', () => {
  it('keeps only web addresses, and adds https when missing', () => {
    expect(safeUrl('https://claude.ai/chat/abc')).toBe('https://claude.ai/chat/abc')
    expect(safeUrl('claude.ai/project/1')).toBe('https://claude.ai/project/1')
    expect(safeUrl('javascript:alert(1)')).toBe('')
    expect(safeUrl('data:text/html,hi')).toBe('')
    expect(safeUrl('   ')).toBe('')
  })
})

describe('pasted snippets', () => {
  it('take their title from the first line and find the first link', () => {
    expect(readSnippet('Junior designer at Acme\nApply by Friday\nhttps://jobs.example.com/42 more')).toEqual({
      title: 'Junior designer at Acme',
      text: 'Junior designer at Acme\nApply by Friday\nhttps://jobs.example.com/42 more',
      url: 'https://jobs.example.com/42',
    })
  })

  it('skip a bare link as the title', () => {
    expect(readSnippet('https://example.com/post\n\nRead this later').title).toBe('Read this later')
    expect(readSnippet('').title).toBe('Untitled')
  })
})

describe('projects and chats', () => {
  it('deleting a project deletes its chats and nothing else', async () => {
    const thesis = await addProject('Thesis', 'claude.ai/project/t')
    const other = await addProject('Other')
    await addChat(thesis, { title: 'Outline', url: '', snippet: '' })
    await addChat(other, { title: 'Keep me', url: '', snippet: '' })
    await addChat(null, { title: '', url: '', snippet: 'Loose chat\nabout things' })
    await deleteProject(thesis)
    const titles = (await db.claudeItems.toArray()).map((i) => (i.kind === 'project' ? i.name : i.title)).sort()
    expect(titles).toEqual(['Keep me', 'Loose chat', 'Other'])
  })

  it('refuse unsafe links when edited', async () => {
    const id = await addProject('P')
    await updateProject(id, { url: 'javascript:void 0', name: '  New name ' })
    expect(await db.claudeItems.get(id)).toMatchObject({ name: 'New name', url: '' })
  })
})

describe('the inbox', () => {
  it('turns an item into a calendar task with its text and link, and remembers it', async () => {
    const id = await addToInbox({ title: 'Apply to Acme', text: 'Portfolio needed', url: 'https://acme.example/jobs' })
    const taskId = await sendToCalendar(id, '2026-12-16', '09:30')
    const task = await db.items.get(taskId)
    expect(task).toMatchObject({ title: 'Apply to Acme', date: '2026-12-16', startTime: '09:30', details: 'Portfolio needed\n\nhttps://acme.example/jobs' })
    const item = (await db.claudeItems.get(id)) as InboxItem
    expect(item.sentTo).toEqual({ itemId: taskId, date: '2026-12-16' })
    expect(item.doneAt).toBeNull()
    await setInboxDone(id, true)
    expect(((await db.claudeItems.get(id)) as InboxItem).doneAt).toBeTypeOf('number')
  })

  it("makes all-day tasks without a time, and doesn't repeat a link already in the text", async () => {
    const id = await addChat(null, { title: 'Ideas', url: 'https://claude.ai/chat/1', snippet: 'See https://claude.ai/chat/1' })
    const task = await db.items.get(await sendToCalendar(id, '2026-12-20'))
    expect(task).toMatchObject({ startTime: null, details: 'See https://claude.ai/chat/1' })
    expect(taskDetails({ text: '', url: '' })).toBe('')
  })

  it('refuses to send a project', async () => {
    await expect(sendToCalendar(await addProject('P'), '2026-12-20')).rejects.toThrow()
  })
})
