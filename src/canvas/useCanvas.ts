import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'

/** The connection, null when there is none, undefined while loading. */
export const useCanvasSettings = () => useLiveQuery(async () => (await db.canvas.get('settings')) ?? null)
