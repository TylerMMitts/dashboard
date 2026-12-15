import { useEffect, useRef, useState } from 'react'
import { backupName, lastBackupAt, makeBackup, noteBackupMade, readBackup, restoreBackup, type Backup } from '../db/backup'
import { SketchCard } from '../ui/SketchCard'

const DAY = 86_400_000

const when = (at: number, now: number) => {
  const days = Math.floor((now - at) / DAY)
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`
}

/** Everything lives only on this device: backups, and whether the browser has promised to keep it. */
export function DeviceCard() {
  const [kept, setKept] = useState<boolean | null>(null)
  const [last, setLast] = useState(lastBackupAt)
  // Read once per visit to the Dashboard; good enough for "days ago".
  const [now] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; problem?: boolean } | null>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let live = true
    void navigator.storage?.persisted?.().then((yes) => live && setKept(yes)).catch(() => {})
    return () => {
      live = false
    }
  }, [])

  async function exportAll() {
    setBusy(true)
    setMessage(null)
    try {
      const backup = await makeBackup()
      const file = new Blob([JSON.stringify(backup)], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = backupName(backup.madeAt)
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
      noteBackupMade(backup.madeAt)
      setLast(backup.madeAt)
      setMessage({ text: `Saved ${link.download}. Keep it somewhere safe, like a cloud drive or another device.` })
    } catch (error) {
      console.error('Could not make a backup', error)
      setMessage({ text: "Couldn't make the backup. Try again.", problem: true })
    } finally {
      setBusy(false)
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return
    setMessage(null)
    const read = readBackup(await file.text())
    if (typeof read === 'string') setMessage({ text: read, problem: true })
    else setPending(read)
    if (picker.current) picker.current.value = ''
  }

  async function restore(backup: Backup) {
    setBusy(true)
    try {
      await restoreBackup(backup)
      // Start fresh so every tab, and the game's clock, reads the restored data.
      location.reload()
    } catch (error) {
      console.error('Could not restore the backup', error)
      setMessage({ text: "Couldn't restore that backup. Nothing was changed.", problem: true })
      setPending(null)
      setBusy(false)
    }
  }

  const stale = last === null || now - last > 14 * DAY
  return (
    <SketchCard title="This device">
      <p className="text-base">
        Everything is stored only in this browser on this device, with no copy anywhere else.{' '}
        {kept === true && 'The browser has agreed to keep it, even when space runs low.'}
        {kept === false && 'The browser may clear it if space runs low; on an iPad, add the app to the Home Screen to keep it safer.'}
      </p>
      <p className={`mt-2 text-base ${stale ? 'inline-block bg-sticky px-1' : 'text-pencil'}`}>
        {last === null ? 'No backup made on this device yet.' : `Last backup: ${when(last, Math.max(now, last))}.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn btn-main" disabled={busy} onClick={() => void exportAll()}>
          Save a backup
        </button>
        <button className="btn" disabled={busy} onClick={() => picker.current?.click()}>
          Restore a backup
        </button>
        <input ref={picker} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => void pick(e.target.files?.[0])} />
      </div>
      {pending && (
        <div className="mt-3 grid gap-2 bg-sticky px-3 py-2" role="alert">
          <p>
            Replace everything on this device with the backup from {new Date(pending.madeAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}?
            Anything added here since then will be gone. The Canvas connection isn't in backups, so it stays as it is here.
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="btn" disabled={busy} onClick={() => void restore(pending)}>
              Replace everything
            </button>
            <button className="btn" disabled={busy} onClick={() => setPending(null)}>
              Keep what's here
            </button>
          </div>
        </div>
      )}
      {message && (
        <p className={`mt-3 text-base ${message.problem ? 'bg-sticky px-1' : ''}`} role={message.problem ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
    </SketchCard>
  )
}
