import { safeUrl } from '../app/safeUrl'
import type { DayString } from '../calendar/types'
import { db } from '../db/db'
import { newId } from '../db/newId'
import { CLOSED, STATUSES, type JobApplication, type JobStatus } from './types'

/** Every write to the job tracker. Views read with useJobs.ts. */

export const MAX_FIELD = 120

const clean = (text: string) => text.trim().slice(0, MAX_FIELD)

export interface NewJob {
  company: string
  role: string
  url: string
  status: JobStatus
  appliedOn: DayString | ''
}

export async function addJob(job: NewJob, today: DayString): Promise<string> {
  const row: JobApplication = {
    id: newId(),
    company: clean(job.company),
    role: clean(job.role),
    url: safeUrl(job.url),
    status: job.status,
    appliedOn: job.status === 'want' ? '' : job.appliedOn || today,
    notes: '',
    history: [{ status: job.status, day: today }],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  await db.jobs.add(row)
  return row.id
}

/** A new status is added to the history. Moving on from "Want to apply" dates the application today, unless it has a date. */
export async function setJobStatus(id: string, status: JobStatus, today: DayString): Promise<void> {
  await db.jobs.where('id').equals(id).modify((job) => {
    if (job.status === status) return
    job.status = status
    job.history = [...job.history, { status, day: today }]
    if (status !== 'want' && !job.appliedOn) job.appliedOn = today
    job.updatedAt = Date.now()
  })
}

export async function updateJob(id: string, edit: Partial<Pick<JobApplication, 'company' | 'role' | 'url' | 'appliedOn' | 'notes'>>): Promise<void> {
  await db.jobs.update(id, {
    ...edit,
    ...(edit.company !== undefined && { company: clean(edit.company) }),
    ...(edit.role !== undefined && { role: clean(edit.role) }),
    ...(edit.url !== undefined && { url: safeUrl(edit.url) }),
    updatedAt: Date.now(),
  })
}

export const deleteJob = (id: string) => db.jobs.delete(id)

export const statusName = (status: JobStatus) => STATUSES.find((s) => s.id === status)!.name
export const isClosed = (job: JobApplication) => CLOSED.includes(job.status)

/** Open ones first, furthest along first, then the most recently changed. */
export function sortJobs(jobs: JobApplication[]): JobApplication[] {
  const rank = (s: JobStatus) => STATUSES.findIndex((x) => x.id === s)
  return [...jobs].sort(
    (a, b) => Number(isClosed(a)) - Number(isClosed(b)) || (isClosed(a) ? 0 : rank(b.status) - rank(a.status)) || b.updatedAt - a.updatedAt,
  )
}
