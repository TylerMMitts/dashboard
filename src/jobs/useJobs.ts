import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { JobApplication } from './types'

/** Every job application. Undefined while loading. */
export const useJobs = (): JobApplication[] | undefined => useLiveQuery(() => db.jobs.toArray())
