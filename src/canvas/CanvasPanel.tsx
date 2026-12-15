import { useState, type FormEvent } from 'react'
import { connectCanvas, connectCanvasFeed, forgetCanvas, syncCanvas } from './repo'
import type { CanvasSettings, SyncReport } from './types'
import { useCanvasSettings } from './useCanvas'

/** Connecting Canvas, syncing, and what the last sync did. Lives under the calendar. */
export function CanvasPanel() {
  const settings = useCanvasSettings()
  const [changing, setChanging] = useState(false)
  if (settings === undefined) return null
  if (!settings || changing)
    return <ConnectForm initial={settings?.origin ?? ''} initialWay={settings?.mode ?? 'token'} onDone={() => setChanging(false)} canCancel={!!settings} />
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

function ConnectForm({
  initial,
  initialWay,
  onDone,
  canCancel,
}: {
  initial: string
  initialWay: 'token' | 'feed'
  onDone: () => void
  canCancel: boolean
}) {
  const [way, setWay] = useState(initialWay)
  const [address, setAddress] = useState(initial)
  const [token, setToken] = useState('')
  const [feed, setFeed] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  async function connect(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    const message = way === 'feed' ? await connectCanvasFeed(feed) : await connectCanvas(address, token)
    if (message) {
      setProblem(message)
      setBusy(false)
      return
    }
    setToken('')
    setFeed('')
    const report = await syncCanvas()
    setBusy(false)
    if (report.ok) onDone()
    else setProblem(report.error)
  }

  return (
    <form onSubmit={connect} className="grid gap-3">
      <p>Bring your Canvas assignments onto the calendar as tasks. There are two ways to connect:</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="How to connect">
        <button type="button" className="chip px-3" aria-pressed={way === 'token'} onClick={() => setWay('token')}>
          With an access token
        </button>
        <button type="button" className="chip px-3" aria-pressed={way === 'feed'} onClick={() => setWay('feed')}>
          With the calendar feed
        </button>
      </div>
      {way === 'token' ? (
        <>
          <p className="text-base text-pencil">
            The fuller way: it also ticks assignments off once you've submitted them. Some schools turn tokens off; if the button in
            Canvas is greyed out, use the calendar feed instead.
          </p>
          <ol className="ml-6 list-decimal text-base">
            <li>Your school's Canvas address, as in your browser's address bar when you're on Canvas.</li>
            <li>
              An access token: in Canvas, open <b>Account</b>, then <b>Settings</b>, and press <b>+ New access token</b>. Name it
              "Paper Trail", leave the expiry date empty or pick one, and copy the token it shows.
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
        </>
      ) : (
        <>
          <p className="text-base text-pencil">
            Works even when tokens are turned off. The feed doesn't say what you've submitted, so you tick Canvas tasks yourself, which
            still earns sticky notes.
          </p>
          <ol className="ml-6 list-decimal text-base">
            <li>
              In Canvas, click <b>Calendar</b> in the left sidebar.
            </li>
            <li>
              At the bottom right, click <b>Calendar Feed</b> and copy the address it shows.
            </li>
          </ol>
          <label className="field">
            <span>Calendar Feed address</span>
            <input
              value={feed}
              onChange={(e) => setFeed(e.target.value)}
              placeholder="https://school.instructure.com/feeds/calendars/user_….ics"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              required
            />
          </label>
          <p className="text-base text-pencil">
            Keep this address private: anyone who has it can see your Canvas calendar. It stays in this browser and is only ever sent to
            your Canvas, through this app's own server, which doesn't keep it.
          </p>
        </>
      )}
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
        Connected to <b>{new URL(settings.origin).hostname}</b>
        {settings.mode === 'feed' ? ' through your calendar feed' : ' with an access token'}. Assignments with due dates show on the
        calendar as blue tasks.
        Press <b>Sync Canvas</b> above for new ones.
      </p>
      {report && settings.lastSyncAt && <Report report={report} at={settings.lastSyncAt} />}
      <p className="text-base text-pencil">
        {settings.mode === 'feed'
          ? "Sync brings in work due from two weeks ago onward and updates titles and dates. The feed doesn't say what you've submitted, so tick those yourself."
          : "Sync brings in work due from two weeks ago onward that isn't submitted yet, updates titles and dates, and ticks an assignment once you've submitted it on Canvas."} Changes you make to a Canvas task are replaced at the next sync; ones you throw away stay
        away.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" onClick={onChange}>
          Change how it connects
        </button>
        {forgetting ? (
          <>
            <span>
              Disconnect and delete the saved {settings.mode === 'feed' ? 'feed address' : 'token'}? Assignments already on the calendar stay.
            </span>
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
