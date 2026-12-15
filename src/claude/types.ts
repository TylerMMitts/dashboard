import type { DayString } from '../calendar/types'

/**
 * The Claude hub is filled in by hand: nothing here is read from claude.ai, because there's no official way
 * to list a person's projects and chats (INTEGRATIONS.md). All three kinds share one table.
 */

export interface ClaudeProject {
  kind: 'project'
  id: string
  name: string
  /** A link to the project on claude.ai, or ''. */
  url: string
  notes: string
  createdAt: number
}

/** A saved chat: its link and whatever part of it is worth keeping. */
export interface ClaudeChat {
  kind: 'chat'
  id: string
  /** Null for chats outside any project. */
  projectId: string | null
  title: string
  url: string
  snippet: string
  createdAt: number
}

/** Something to act on later, such as a job listing. Becomes a task when dragged or sent to the calendar. */
export interface InboxItem {
  kind: 'inbox'
  id: string
  title: string
  text: string
  url: string
  createdAt: number
  /** Set when it's been handled; done items are kept in a list of their own. */
  doneAt: number | null
  /** The last task made from it. */
  sentTo: { itemId: string; date: DayString } | null
}

export type ClaudeItem = ClaudeProject | ClaudeChat | InboxItem
