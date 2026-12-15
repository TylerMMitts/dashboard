import { useState, type FormEvent } from 'react'
import { parseDay } from '../calendar/dates'
import type { DayString } from '../calendar/types'
import { useToday } from '../calendar/useCalendar'
import { addJob, deleteJob, isClosed, MAX_FIELD, setJobStatus, sortJobs, statusName, updateJob } from '../jobs/repo'
import { STATUSES, type JobApplication, type JobStatus } from '../jobs/types'
import { useJobs } from '../jobs/useJobs'
import { SketchCard } from '../ui/SketchCard'

/** Job applications and where each one stands. Kept by hand; everything stays in this browser. */
export function JobsTab() {
  const jobs = useJobs()
  const [filter, setFilter] = useState<'open' | 'closed' | JobStatus | 'all'>('open')
  const sorted = sortJobs(jobs ?? [])
  const shown = sorted.filter((job) =>
    filter === 'all' ? true : filter === 'open' ? !isClosed(job) : filter === 'closed' ? isClosed(job) : job.status === filter,
  )
  const countOf = (status: JobStatus) => sorted.filter((j) => j.status === status).length

  return (
    <>
      <h1 className="mb-2 text-4xl sm:text-5xl">Jobs</h1>
      <p className="mb-6 text-pencil">Jobs you've applied to, or mean to, and where each one stands. Everything stays in this browser.</p>
      <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <AddJob />
        <SketchCard title="Applications">
          {jobs && jobs.length === 0 ? (
            <p className="text-pencil">Nothing here yet. Add a job you've applied to, or one you want to.</p>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Show">
                {(
                  [
                    ['open', `Open (${sorted.filter((j) => !isClosed(j)).length})`],
                    ...STATUSES.filter((s) => countOf(s.id) > 0).map((s) => [s.id, `${s.name} (${countOf(s.id)})`] as const),
                    ['closed', `Closed (${sorted.filter(isClosed).length})`],
                    ['all', `All (${sorted.length})`],
                  ] as const
                ).map(([id, label]) => (
                  <button key={id} className="chip px-3" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                    {label}
                  </button>
                ))}
              </div>
              {shown.length === 0 ? (
                <p className="text-pencil">None of these.</p>
              ) : (
                <ul className="divide-y divide-ink/15">
                  {shown.map((job) => (
                    <JobRow key={job.id} job={job} />
                  ))}
                </ul>
              )}
            </>
          )}
        </SketchCard>
      </div>
    </>
  )
}

/** "Dec 3", or "Dec 3, 2025" for another year. */
function shortDate(day: DayString, today: DayString) {
  const sameYear = day.slice(0, 4) === today.slice(0, 4)
  return parseDay(day).toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) })
}

function daysSince(day: DayString, today: DayString) {
  const days = Math.round((parseDay(today).getTime() - parseDay(day).getTime()) / 86_400_000)
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
}

function AddJob() {
  const today = useToday()
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState<JobStatus>('applied')
  const [appliedOn, setAppliedOn] = useState<DayString | ''>('')
  const [failed, setFailed] = useState(false)

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!company.trim() && !role.trim()) return
    try {
      await addJob({ company, role, url, status, appliedOn: appliedOn || today }, today)
      setCompany('')
      setRole('')
      setUrl('')
      setAppliedOn('')
      setFailed(false)
    } catch (error) {
      console.error('Could not add the job', error)
      setFailed(true)
    }
  }

  return (
    <SketchCard title="Add a job">
      <form onSubmit={add} className="grid gap-3">
        <label className="field">
          <span>Company</span>
          <input value={company} maxLength={MAX_FIELD} onChange={(e) => setCompany(e.target.value)} />
        </label>
        <label className="field">
          <span>Role</span>
          <input value={role} maxLength={MAX_FIELD} onChange={(e) => setRole(e.target.value)} />
        </label>
        <label className="field">
          <span>Link to the posting (optional)</span>
          <input inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} />
        </label>
        <label className="field">
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as JobStatus)}>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        {status !== 'want' && (
          <label className="field">
            <span>Applied on</span>
            <input type="date" value={appliedOn || today} max={today} onChange={(e) => setAppliedOn(e.target.value)} />
          </label>
        )}
        <button className="btn btn-main justify-self-start" disabled={!company.trim() && !role.trim()}>
          Add
        </button>
        {failed && (
          <p role="alert" className="bg-sticky px-2">
            Couldn't save that. Try again.
          </p>
        )}
      </form>
    </SketchCard>
  )
}

function JobRow({ job }: { job: JobApplication }) {
  const today = useToday()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const title = [job.role, job.company].filter(Boolean).join(' at ')

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
        <div className="min-w-48 flex-1">
          <p className={isClosed(job) && job.status !== 'accepted' ? 'text-pencil' : ''}>{title}</p>
          <p className="text-base text-pencil">
            {job.appliedOn ? `Applied ${shortDate(job.appliedOn, today)}, ${daysSince(job.appliedOn, today)}` : 'Not applied yet'}
            {job.url && (
              <>
                {' · '}
                <a href={job.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline">
                  Posting
                </a>
              </>
            )}
          </p>
        </div>
        <label className="field w-44">
          <span className="sr-only">Status of {title}</span>
          <select value={job.status} onChange={(e) => void setJobStatus(job.id, e.target.value as JobStatus, today)}>
            {STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" aria-expanded={open} aria-label={`${title} details`} onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Details'}
        </button>
      </div>
      {job.notes && !open && <p className="mt-1 line-clamp-2 text-base whitespace-pre-wrap">{job.notes}</p>}
      {open && (
        <div className="mt-2 grid gap-3">
          <p className="text-base text-pencil">
            {job.history.map((h) => `${statusName(h.status)} ${shortDate(h.day, today)}`).join(' → ')}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <SavedField key={job.company} label="Company" value={job.company} onSave={(company) => void updateJob(job.id, { company })} />
            <SavedField key={job.role} label="Role" value={job.role} onSave={(role) => void updateJob(job.id, { role })} />
            <SavedField key={job.url} label="Link to the posting" value={job.url} onSave={(url) => void updateJob(job.id, { url })} />
            <label className="field">
              <span>Applied on</span>
              <input
                type="date"
                value={job.appliedOn}
                max={today}
                onChange={(e) => void updateJob(job.id, { appliedOn: e.target.value })}
              />
            </label>
          </div>
          <SavedField
            key={job.notes}
            label="Notes: contacts, interview dates, follow-ups"
            value={job.notes}
            multiline
            onSave={(notes) => void updateJob(job.id, { notes })}
          />
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2" role="alert">
              <span>Delete {title} for good?</span>
              <button className="btn" onClick={() => void deleteJob(job.id)}>
                Delete
              </button>
              <button className="btn" onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </div>
          ) : (
            <button className="btn justify-self-start" onClick={() => setConfirming(true)}>
              Delete
            </button>
          )}
        </div>
      )}
    </li>
  )
}

/** A field that saves when you leave it. */
function SavedField({ label, value, multiline, onSave }: { label: string; value: string; multiline?: boolean; onSave: (value: string) => void }) {
  const [text, setText] = useState(value)
  const save = () => {
    if (text !== value) onSave(text)
  }
  return (
    <label className="field">
      <span>{label}</span>
      {multiline ? (
        <textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} onBlur={save} />
      ) : (
        <input value={text} maxLength={label === 'Link to the posting' ? undefined : MAX_FIELD} onChange={(e) => setText(e.target.value)} onBlur={save} />
      )}
    </label>
  )
}
