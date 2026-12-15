import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import { addJob, setJobStatus, sortJobs, updateJob } from './repo'

beforeEach(async () => {
  await db.jobs.clear()
})

describe('job applications', () => {
  it('adds a job, dates it, and blocks unsafe links', async () => {
    const id = await addJob({ company: ' Acme ', role: 'Analyst', url: 'javascript:alert(1)', status: 'applied', appliedOn: '' }, '2026-12-15')
    const job = (await db.jobs.get(id))!
    expect(job).toMatchObject({ company: 'Acme', url: '', appliedOn: '2026-12-15', history: [{ status: 'applied', day: '2026-12-15' }] })
  })

  it('leaves a job not applied to yet undated until it moves on', async () => {
    const id = await addJob({ company: 'Acme', role: '', url: 'acme.example/jobs/1', status: 'want', appliedOn: '2026-12-01' }, '2026-12-15')
    expect((await db.jobs.get(id))!).toMatchObject({ appliedOn: '', url: 'https://acme.example/jobs/1' })
    await setJobStatus(id, 'applied', '2026-12-16')
    await setJobStatus(id, 'applied', '2026-12-17')
    await setJobStatus(id, 'interview', '2026-12-20')
    const job = (await db.jobs.get(id))!
    expect(job.appliedOn).toBe('2026-12-16')
    expect(job.history.map((h) => h.status)).toEqual(['want', 'applied', 'interview'])
  })

  it('edits fields, and sorts open ones first, furthest along first', async () => {
    const a = await addJob({ company: 'A', role: '', url: '', status: 'applied', appliedOn: '' }, '2026-12-15')
    const b = await addJob({ company: 'B', role: '', url: '', status: 'rejected', appliedOn: '' }, '2026-12-15')
    const c = await addJob({ company: 'C', role: '', url: '', status: 'offer', appliedOn: '' }, '2026-12-15')
    await updateJob(a, { notes: 'Call back Friday', company: '  A Co  ' })
    const jobs = await db.jobs.toArray()
    expect(jobs.find((j) => j.id === a)).toMatchObject({ company: 'A Co', notes: 'Call back Friday' })
    expect(sortJobs(jobs).map((j) => j.id)).toEqual([c, a, b])
  })
})
