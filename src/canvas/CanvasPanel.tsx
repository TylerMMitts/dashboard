import { useState, type FormEvent } from 'react'
import { connectCanvas, forgetCanvas, syncCanvas } from './repo'
import type { CanvasSettings, SyncReport } from './types'
import { useCanvasSettings } from './useCanvas'

/** Connecting Canvas, syncing, and what the last sync did. Lives under the calendar. */
export function CanvasPanel() {
  const settings = useCanvasSettings()
  const [changing, setChanging] = useState(false)
  if (settings === undefined) return null
  if (!settings || changing) return <ConnectForm initial={settings?.origin ?? ''} onDone={() => setChanging(false)} canCancel={!!settings} />
  return <Connected settings={settings} onChange={() => setChanging(true)} />
}

/** The button in the calendar's toolbar. */
export function SyncButton() {
  const settings = useCanvasSettings()
  const [syncing, setSyncing] = useState(false)
  if (!settings) return null
  return (
    <button
      className="btn"
      disabled={syncing}
      onClick={() => {
        setSyncing(true)
        void syncCanvas().finally(() => setSyncing(false))
      }}
    >
      {syncing ? 'Syncing…' : 'Sync Canvas'}
    </button>
  )
}

function ConnectForm({ initial, onDone, canCancel }: { initial: string; onDone: () => void; canCancel: boolean }) {
  const [address, setAddress] = useState(initial)
  const [token, setToken] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  async function connect(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    const message = await connectCanvas(address, token)
    if (message) {
      setProblem(message)
      setBusy(false)
      return
    }
    setToken('')
    const report = await syncCanvas()
    setBusy(false)
    if (report.ok) onDone()
    else setProblem(report.error)
  }

  return (
    <form onSubmit={connect} className="grid gap-3">
      <p>Bring your Canvas assignments onto the calendar as tasks. You'll need two things from Canvas:</p>
      <ol className="ml-6 list-decimal text-base">
        <li>Your school's Canvas address, as in your browser's address bar when you're on Canvas.</li>
        <li>
          An access token: in Canvas, open <b>Account</b>, then <b>Settings</b>, and press <b>+ New access token</b>. Name it
          "Paper Trail", leave the expiry date empty or pick one, and copy the token it shows. Some schools turn this off.
        </li>
      </ol>
      <label className="field">
        <span>Canvas address</span>
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="https://school.instructure.com" inputMode="url" autoComplete="off" required />
      </label>
      <label className="field">
        <span>Access token</span>
        <input type="password" value={token} onChange={(e) => setToken(e.target.value)} autoComplete="off" spellCheck={false} required />
      </label>
      <p className="text-base text-pencil">
        Both stay in this browser. The token is only ever sent to your Canvas, through this app's own server, which doesn't keep it.
      </p>
      {problem && (
        <p role="alert" className="border-l-4 border-ink bg-sticky px-3 py-1">
          {problem}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-main" disabled={busy}>
          {busy ? 'Connecting…' : 'Connect and sync'}
        </button>
        {canCancel && (
          <button type="button" className="btn" onClick={onDone}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

function Connected({ settings, onChange }: { settings: CanvasSettings; onChange: () => void }) {
  const [forgetting, setForgetting] = useState(false)
  const report = settings.lastReport
  return (
    <div className="grid gap-3">
      <p>
        Connected to <b>{new URL(settings.origin).hostname}</b>. Assignments with due dates show on the calendar as blue tasks.
        Press <b>Sync Canvas</b> above for new ones.
      </p>
      {report && settings.lastSyncAt && <Report report={report} at={settings.lastSyncAt} />}
      <p className="text-base text-pencil">
        Sync brings in work due from two weeks ago onward that isn't submitted yet, updates titles and dates, and ticks an assignment
        once you've submitted it on Canvas. Changes you make to a Canvas task are replaced at the next sync; ones you throw away stay
        away.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" onClick={onChange}>
          Change address or token
        </button>
        {forgetting ? (
          <>
            <span>Disconnect and delete the saved token? Assignments already on the calendar stay.</span>
            <button className="btn btn-main" onClick={() => void forgetCanvas()}>
              Disconnect
            </button>
            <button className="btn" onClick={() => setForgetting(false)}>
              Keep
            </button>
          </>
        ) : (
          <button className="btn btn-quiet" onClick={() => setForgetting(true)}>
            Disconnect…
          </button>
        )}
      </div>
    </div>
  )
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

function Report({ report, at }: { report: SyncReport; at: number }) {
  const when = new Date(at).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })
  if (!report.ok)
    return (
      <p role="alert" className="border-l-4 border-ink bg-sticky px-3 py-1">
        The last sync ({when}) didn't work. {report.error}
      </p>
    )
  const did = [
    report.added && `${report.added} added`,
    report.updated && `${report.updated} updated`,
    report.ticked && `${report.ticked} ticked as submitted`,
  ].filter(Boolean)
  const left = [
    report.noDueDate && `${plural(report.noDueDate, 'assignment')} without a due date`,
    report.skipped && `${report.skipped} already submitted or long past`,
    report.closedCourses && `${plural(report.closedCourses, 'course')} that wouldn't share assignments`,
  ].filter(Boolean)
  return (
    <p className="text-base">
      Last synced {when}, {plural(report.courses, 'course')}: {did.length ? did.join(', ') : 'nothing new'}.
      {left.length > 0 && <span className="text-pencil"> Left out: {left.join('; ')}.</span>}
    </p>
  )
}
