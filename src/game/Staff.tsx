import { SketchCard } from '../ui/SketchCard'
import { NameField, Swatches } from './Controls'
import { DESTINATIONS, MAX_NAME } from './logic/catalog'
import { hasStations } from './logic/factory'
import { upgradeInfo } from './logic/rules'
import {
  canHire,
  changeStaffSettings,
  customizeEmployee,
  hire,
  isHired,
  JOB_IDS,
  JOBS,
  KEEP_COIN_OPTIONS,
  KEEP_OPTIONS,
  setOnDuty,
  SHARES,
  staffState,
  THEME_NAMES,
  type JobId,
  type ThemeId,
} from './logic/staff'
import type { Employee, GameSave, StaffSettings } from './logic/types'
import { play } from './save'
import { StaffFigure } from './scene/art'
import { useWorkday } from './staffClock'
import { count } from './text'

/** Notes the staff and machines never use. */
export function KeepNotes({ save }: { save: GameSave }) {
  return (
    <label className="field mt-1 mb-1">
      <span>Notes they leave for you</span>
      <select value={save.staff.keepNotes} onChange={(e) => change({ keepNotes: Number(e.target.value) })}>
        {KEEP_OPTIONS.map((n) => (
          <option key={n} value={n}>
            {n === 0 ? 'None' : `The last ${n}`}
          </option>
        ))}
      </select>
    </label>
  )
}

/** What staff and machines leave alone, for the hiring board window. Coins only matter once there are machines. */
export function Savings({ save }: { save: GameSave }) {
  return (
    <div>
      <h4 className="text-lg">Savings</h4>
      <p className="text-base text-pencil">Staff and machines never touch these. Wages are paid regardless.</p>
      <KeepNotes save={save} />
      {hasStations(save) && (
        <label className="field mb-1">
          <span>Coins they leave for you</span>
          <select value={save.staff.keepCoins} onChange={(e) => change({ keepCoins: Number(e.target.value) })}>
            {KEEP_COIN_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n === 0 ? 'None' : count(n, 'coin')}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}

export const change = (settings: Partial<Omit<StaffSettings, 'sorted'>>) => void play((s) => changeStaffSettings(s, settings))

/** Who works here, and where to find them. Hiring and settings happen in the game window. */
export function Staff({ save }: { save: GameSave }) {
  if (!save.upgrades.includes('plane-workshop')) return null
  const wages = save.employees.filter((e) => e.on).reduce((sum, e) => sum + JOBS[e.job].wage, 0)
  return (
    <SketchCard title="Staff">
      <p className="text-base">
        {save.employees.length === 0
          ? 'Nobody works here yet.'
          : `${new Intl.ListFormat('en').format(save.employees.map((e) => e.name))}${wages > 0 ? `, up to ${count(wages, 'coin')} a day` : ''}.`}
      </p>
      <p className="mt-1 text-base text-pencil">
        Hire people, and put them on or off duty, at the HIRING board beside the shop door. Tap someone at work to change how they
        do their job, their name or their color.
      </p>
    </SketchCard>
  )
}

/** What pops up over the hiring board: everyone who works here, on or off duty, and the jobs still open. */
export function HiringPicker({ save }: { save: GameSave }) {
  const today = useWorkday()
  const open = JOB_IDS.filter((job) => !isHired(save, job))
  return (
    <div className="grid gap-2">
      {save.employees.length > 0 && (
        <>
          <p className="text-base text-pencil">
            Wages are paid at each person's first job of the day, and only on days you open the app. No work, no wage.
          </p>
          <ul className="divide-y divide-ink/15">
            {save.employees.map((employee) => {
              const { mood, text } = staffState(save, employee, today)
              return (
                <li key={employee.job} className="flex items-center gap-2 py-1">
                  <Portrait job={employee.job} color={employee.color} />
                  <span className="min-w-0 flex-1">
                    {employee.name}
                    <span className="block text-base text-pencil">
                      {JOBS[employee.job].name}, {JOBS[employee.job].wage} a day
                    </span>
                    <span className={`block text-base ${mood === 'unpaid' ? 'bg-sticky px-1' : ''}`}>{text}</span>
                  </span>
                  <OnDuty employee={employee} />
                </li>
              )
            })}
          </ul>
        </>
      )}
      {(save.employees.length > 0 || hasStations(save)) && <Savings save={save} />}
      {open.length > 0 && (
        <>
          {save.employees.length > 0 && <h4 className="text-lg">Hiring</h4>}
          <ul className="divide-y divide-ink/15">
            {open.map((job) => {
              const { name, about, color, coins, wage, needs } = JOBS[job]
              const locked = !save.upgrades.includes(needs)
              return (
                <li key={job} className="flex items-center gap-2 py-1.5">
                  <Portrait job={job} color={color} />
                  <span className="min-w-0 flex-1">
                    {name}
                    <span className="block text-base text-pencil">{about}</span>
                    <span className="block text-base">
                      {locked ? `Needs the ${upgradeInfo(needs).name}` : `${count(coins, 'coin')}, then ${wage} a day`}
                    </span>
                  </span>
                  {!locked && (
                    <button className="btn" disabled={!canHire(save, job)} aria-label={`Hire a ${name.toLowerCase()}`} onClick={() => void play((s) => hire(s, job))}>
                      Hire
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

/** What pops up over someone at work, and follows them: how they're doing, how they work, their name and color. */
export function WorkerPicker({ save, job }: { save: GameSave; job: JobId }) {
  const today = useWorkday()
  const employee = save.employees.find((e) => e.job === job)
  if (!employee) return null
  const { name, color } = employee
  const { mood, text } = staffState(save, employee, today)
  return (
    <div className="grid gap-2">
      <p className="text-base text-pencil">
        {JOBS[job].name}, {JOBS[job].wage} a day. {JOBS[job].about}
      </p>
      <p className={`text-base ${mood === 'unpaid' ? 'bg-sticky px-1' : ''}`}>{text}</p>
      <OnDuty employee={employee} label="On duty (off duty, they go home and aren't paid)" />
      <Behavior job={job} settings={save.staff} />
      <NameField key={name} label="Name" value={name} max={MAX_NAME} onSave={(next) => void play((s) => customizeEmployee(s, job, { name: next }))} />
      <div>
        <p>Color</p>
        <Swatches label={`${name}'s color`} value={color} onPick={(next) => void play((s) => customizeEmployee(s, job, { color: next }))} />
      </div>
    </div>
  )
}

function OnDuty({ employee, label = 'On duty' }: { employee: Employee; label?: string }) {
  return (
    <label className="flex min-h-11 shrink-0 items-center gap-2 text-base">
      <input
        type="checkbox"
        className="check"
        checked={employee.on}
        onChange={(e) => {
          const onDuty = e.target.checked
          void play((s) => setOnDuty(s, employee.job, onDuty))
        }}
      />
      {label}
    </label>
  )
}

const Portrait = ({ job, color }: { job: JobId; color: string }) => (
  <svg viewBox="-24 -64 48 70" className="scene h-14 w-10 shrink-0" aria-hidden="true">
    <StaffFigure job={job} color={color} mood="working" />
  </svg>
)

/** How someone does their job. The runner and the plane maker have nothing to choose. */
function Behavior({ job, settings }: { job: JobId; settings: StaffSettings }) {
  if (job === 'folder') {
    return (
      <label className="field">
        <span>New notes to recycle</span>
        <select value={settings.share} onChange={(e) => change({ share: Number(e.target.value) })}>
          {SHARES.map(([share, name]) => (
            <option key={share} value={share}>
              {name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  if (job === 'pilot') {
    return (
      <>
        <label className="field">
          <span>Everyday deliveries go to</span>
          <select value={settings.destination} onChange={(e) => change({ destination: e.target.value })}>
            <option value="best">Wherever pays best</option>
            {DESTINATIONS.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="check" checked={settings.orders} onChange={(e) => change({ orders: e.target.checked })} />
          Fly orders too, and save up for big ones
        </label>
      </>
    )
  }
  if (job === 'painter') {
    return (
      <label className="field">
        <span>Colors for the other buildings</span>
        <select value={settings.theme} onChange={(e) => change({ theme: e.target.value as ThemeId })}>
          {Object.entries(THEME_NAMES).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return null
}
