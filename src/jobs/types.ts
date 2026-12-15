import type { DayString } from '../calendar/types'

/** Where an application stands. Order is the order they usually happen in. */
export const STATUSES = [
  { id: 'want', name: 'Want to apply' },
  { id: 'applied', name: 'Applied' },
  { id: 'interview', name: 'Interviewing' },
  { id: 'offer', name: 'Offer' },
  { id: 'accepted', name: 'Accepted' },
  { id: 'rejected', name: 'Rejected' },
  { id: 'withdrawn', name: 'Withdrawn' },
] as const

export type JobStatus = (typeof STATUSES)[number]['id']

/** Statuses where nothing more is expected. */
export const CLOSED: readonly JobStatus[] = ['accepted', 'rejected', 'withdrawn']

/** One job applied to, or meant to be. */
export interface JobApplication {
  id: string
  company: string
  role: string
  /** The posting. '' when there isn't one; always passed through safeUrl. */
  url: string
  status: JobStatus
  /** The day it was sent, or '' if it hasn't been. */
  appliedOn: DayString | ''
  notes: string
  /** Each status it has had, with the day it changed, oldest first. */
  history: { status: JobStatus; day: DayString }[]
  createdAt: number
  updatedAt: number
}
