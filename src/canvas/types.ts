/** The connection, kept in this browser only. One row, id 'settings'. */
export interface CanvasSettings {
  id: 'settings'
  /** "https://school.instructure.com" */
  origin: string
  token: string
  lastSyncAt: number | null
  lastReport: SyncReport | null
}

/** What the last sync did, shown under the Sync button. */
export interface SyncReport {
  ok: boolean
  /** For the user, when ok is false. */
  error: string
  courses: number
  added: number
  updated: number
  ticked: number
  noDueDate: number
  /** Already submitted, or due over two weeks ago, when first seen: not brought in. */
  skipped: number
  /** Courses Canvas wouldn't show assignments for. */
  closedCourses: number
}

/** The parts of Canvas's answers we use. */
export interface CanvasCourse {
  id: number
  name: string
  course_code: string
}

export interface CanvasAssignment {
  id: number
  course_id: number
  name: string
  /** ISO time in UTC, or null when there is no due date. */
  due_at: string | null
  html_url: string
  points_possible: number | null
  submission?: { workflow_state: string; submitted_at: string | null } | null
}
