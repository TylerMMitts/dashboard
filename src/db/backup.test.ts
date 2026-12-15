import 'fake-indexeddb/auto'
import { beforeEach, expect, it } from 'vitest'
import { makeBackup, readBackup, restoreBackup, type Backup } from './backup'
import { db } from './db'

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()))
})

it('round-trips every table, PDFs included, but never the Canvas connection', async () => {
  await db.notes.add({ id: 'n1', title: 'Hello' } as never)
  await db.jobs.add({ id: 'j1', company: 'Acme' } as never)
  await db.paperFiles.add({ paperId: 'p1', blob: new Blob([new Uint8Array([37, 80, 68, 70, 0, 255])], { type: 'application/pdf' }) })
  await db.canvas.add({ id: 'settings', origin: 'https://school.example', token: 'secret', lastSyncAt: null, lastReport: null })

  const backup = await makeBackup()
  const text = JSON.stringify(backup)
  expect(text).not.toContain('secret')
  expect(backup.tables.canvas).toBeUndefined()

  // Things change after the backup, then it's restored.
  await db.notes.clear()
  await db.jobs.add({ id: 'j2', company: 'Later' } as never)
  const read = readBackup(text)
  expect(typeof read).toBe('object')
  await restoreBackup(read as Backup)

  expect(await db.notes.get('n1')).toMatchObject({ title: 'Hello' })
  expect((await db.jobs.toArray()).map((j) => j.id)).toEqual(['j1'])
  const file = (await db.paperFiles.get('p1'))!
  expect(file.blob.type).toBe('application/pdf')
  expect([...new Uint8Array(await file.blob.arrayBuffer())]).toEqual([37, 80, 68, 70, 0, 255])
  // The connection on this device stays.
  expect(await db.canvas.get('settings')).toMatchObject({ token: 'secret' })
})

it('refuses files that are not backups, damaged, or from a newer version', () => {
  expect(readBackup('not json')).toMatch(/isn't a Paper Trail backup/)
  expect(readBackup('{"format":"other","tables":{}}')).toMatch(/isn't a Paper Trail backup/)
  expect(readBackup(JSON.stringify({ format: 'paper-trail-backup', version: db.verno + 1, tables: {} }))).toMatch(/newer version/)
  expect(readBackup(JSON.stringify({ format: 'paper-trail-backup', version: db.verno, tables: { notes: 'x' } }))).toMatch(/damaged/)
})
