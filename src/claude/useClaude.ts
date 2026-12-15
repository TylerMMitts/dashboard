import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { ClaudeChat, ClaudeProject, InboxItem } from './types'

/** Live reads for the Claude hub. Undefined while loading. Newest first. */

const newestFirst = <T extends { createdAt: number }>(rows: T[]) => rows.sort((a, b) => b.createdAt - a.createdAt)

export const useProjects = () =>
  useLiveQuery(async () => newestFirst((await db.claudeItems.where('kind').equals('project').toArray()) as ClaudeProject[]))

export const useChats = () => useLiveQuery(async () => newestFirst((await db.claudeItems.where('kind').equals('chat').toArray()) as ClaudeChat[]))

export const useInbox = () => useLiveQuery(async () => newestFirst((await db.claudeItems.where('kind').equals('inbox').toArray()) as InboxItem[]))
