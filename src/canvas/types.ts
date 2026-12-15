/** The connection, kept in this browser only. One row, id 'settings'. */
export interface CanvasSettings {
  id: 'settings'
  /** How it connects. Rows saved before the feed existed have none and use a token. */
  mode?: 'token' | 'feed'
  /** "https://school.instructure.com" */
  origin: string
  /** '' when connected by feed. */
  token: string
  /** The private feed address's path, "/feeds/calendars/user_….ics"; '' with a token. Secret, like the token. */
  feedPath?: string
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
  /** A number from the API; the feed's "override-55" for a section's own due date. */
  id: number | string
  course_id: number
  name: string
  /** ISO time in UTC, or null when there is no due date. */
  due_at: string | null
  /** From a feed: an all-day due date, "YYYY-MM-DD", when there's no time. */
  due_day?: string
  html_url: string
  points_possible: number | null
  submission?: { workflow_state: string; submitted_at: string | null } | null
}
