import { safeUrl } from '../app/safeUrl'
import { addDays, formatTime, toDay, toTime } from '../calendar/dates'
import type { CanvasFields } from '../calendar/repo'
import type { CalendarItem, DayString } from '../calendar/types'
import type { CanvasAssignment, CanvasCourse } from './types'

/** Assignments first seen this long after they were due aren't brought in: they'd only fill the Unfinished tab. */
export const LOOK_BACK_DAYS = 14

export interface SyncPlan {
  create: CanvasFields[]
  update: { id: string; fields: CanvasFields }[]
  /** Items to tick because they were submitted on Canvas. */
  tick: string[]
  noDueDate: number
  skipped: number
}

export const isSubmitted = (a: CanvasAssignment) =>
  !!a.submission && (['submitted', 'graded', 'pending_review'].includes(a.submission.workflow_state) || !!a.submission.submitted_at)

/** Pure: compares what Canvas says with the items already brought in, and decides what to change. */
export function planSync({
  origin,
  courses,
  assignments,
  existing,
  today,
}: {
  origin: string
  courses: CanvasCourse[]
  assignments: CanvasAssignment[]
  /** Every item with `canvas` set, the Trash included. */
  existing: CalendarItem[]
  today: DayString
}): SyncPlan {
  const plan: SyncPlan = { create: [], update: [], tick: [], noDueDate: 0, skipped: 0 }
  const byKey = new Map(existing.filter((i) => i.canvas).map((i) => [i.canvas!.key, i]))
  const oldest = addDays(today, -LOOK_BACK_DAYS)

  for (const a of assignments) {
    if (!a.due_at) {
      plan.noDueDate++
      continue
    }
    const due = new Date(a.due_at)
    if (Number.isNaN(due.getTime())) {
      plan.noDueDate++
      continue
    }
    const course = courses.find((c) => c.id === a.course_id)
    const key = `${origin}#${a.id}`
    const item = byKey.get(key)
    const submitted = isSubmitted(a)
    const tickNow = submitted && !!item && !item.canvas!.autoDone && item.trashedAt === null
    const fields = fieldsFor(a, course, key, due, item?.canvas!.autoDone || tickNow)

    if (!item) {
      if (submitted || toDay(due) < oldest) plan.skipped++
      else plan.create.push(fields)
      continue
    }
    if (changed(item, fields)) plan.update.push({ id: item.id, fields })
    if (tickNow) plan.tick.push(item.id)
  }
  return plan
}

function fieldsFor(a: CanvasAssignment, course: CanvasCourse | undefined, key: string, due: Date, autoDone: boolean): CanvasFields {
  const dueTime = toTime(due)
  const url = safeUrl(a.html_url)
  const when = `${due.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}, ${formatTime(dueTime)}`
  const points = a.points_possible ? `${a.points_possible} points` : ''
  return {
    title: course?.course_code ? `${course.course_code}: ${a.name}` : a.name,
    details: [course?.name, `Due ${when}`, points, url].filter(Boolean).join('\n'),
    date: toDay(due),
    canvas: { key, course: course?.name ?? '', url, dueTime, autoDone },
  }
}

function changed(item: CalendarItem, fields: CanvasFields): boolean {
  const a = item.canvas!
  const b = fields.canvas
  return (
    item.title !== fields.title ||
    item.details !== fields.details ||
    item.date !== fields.date ||
    a.course !== b.course ||
    a.url !== b.url ||
    a.dueTime !== b.dueTime ||
    a.autoDone !== b.autoDone
  )
}
