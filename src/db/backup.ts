import { db } from './db'

/**
 * Backups: everything in the database, in one file, to keep safe or to move to another device. The Canvas connection
 * is left out on purpose: its token or feed address is a secret, and a backup file is easy to share by accident.
 * A backup restores into this version of the app or a newer one, never an older one.
 */

export const BACKUP_FORMAT = 'paper-trail-backup'

/** Tables a backup never holds. */
const LEFT_OUT = new Set(['canvas'])

export interface Backup {
  format: typeof BACKUP_FORMAT
  /** The database version it was made from. */
  version: number
  /** Epoch milliseconds. */
  madeAt: number
  tables: Record<string, unknown[]>
}

/** A stored file (a PDF), written as text so it fits in JSON. */
interface PackedBlob {
  $blob: string
  type: string
}

const isPacked = (value: unknown): value is PackedBlob =>
  typeof value === 'object' && value !== null && typeof (value as PackedBlob).$blob === 'string'

async function pack(blob: Blob): Promise<PackedBlob> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  // In slices: String.fromCharCode can't take a whole PDF's bytes at once.
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return { $blob: btoa(text), type: blob.type }
}

function unpack({ $blob, type }: PackedBlob): Blob {
  const text = atob($blob)
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  return new Blob([bytes], { type })
}

/** Stored files are kept as top-level fields of a row (papers' PDFs), so only those are looked at. */
async function packRow(row: object): Promise<object> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(row)) out[key] = value instanceof Blob ? await pack(value) : value
  return out
}

const unpackRow = (row: object): object =>
  Object.fromEntries(Object.entries(row).map(([key, value]) => [key, isPacked(value) ? unpack(value) : value]))

const backedUp = () => db.tables.filter((t) => !LEFT_OUT.has(t.name))

/** Everything, read at one moment. */
export async function makeBackup(): Promise<Backup> {
  const tables = backedUp()
  const rows = await db.transaction('r', tables, () => Promise.all(tables.map((t) => t.toArray())))
  const packed: Record<string, unknown[]> = {}
  for (const [i, table] of tables.entries()) packed[table.name] = await Promise.all(rows[i]!.map((row: object) => packRow(row)))
  return { format: BACKUP_FORMAT, version: db.verno, madeAt: Date.now(), tables: packed }
}

/** Reads a backup file's text. Returns the backup, or a problem to show. */
export function readBackup(text: string): Backup | string {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return "That file isn't a Paper Trail backup."
  }
  const backup = data as Partial<Backup> | null
  if (backup?.format !== BACKUP_FORMAT || typeof backup.tables !== 'object' || backup.tables === null) return "That file isn't a Paper Trail backup."
  if (typeof backup.version !== 'number' || backup.version > db.verno) return 'That backup is from a newer version of Paper Trail. Update this copy first.'
  for (const rows of Object.values(backup.tables)) if (!Array.isArray(rows)) return 'That backup is damaged.'
  return backup as Backup
}

/**
 * Replaces everything on this device with the backup, in one step: if anything fails, nothing changes. The Canvas
 * connection here is kept as it is.
 */
export async function restoreBackup(backup: Backup): Promise<void> {
  const tables = backedUp()
  await db.transaction('rw', tables, async () => {
    for (const table of tables) {
      await table.clear()
      const rows = backup.tables[table.name]
      if (rows?.length) await table.bulkAdd(rows.map((row) => unpackRow(row as object)))
    }
  })
}

/** "paper-trail-2026-12-15.json" */
export const backupName = (madeAt: number) => `paper-trail-${new Date(madeAt).toLocaleDateString('en-CA')}.json`

const LAST_BACKUP = 'paper-trail:last-backup'

/** When this device last made a backup, or null. Kept outside the database so restoring doesn't change it. */
export const lastBackupAt = (): number | null => Number(localStorage.getItem(LAST_BACKUP)) || null
export const noteBackupMade = (at: number) => localStorage.setItem(LAST_BACKUP, String(at))
