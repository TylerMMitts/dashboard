import { useState } from 'react'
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
    <label className="field mt-1 mb-3">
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

export const change = (settings: Partial<Omit<StaffSettings, 'sorted'>>) => void play((s) => changeStaffSettings(s, settings))

/** The hiring board, and everyone who already works here. */
export function Staff({ save }: { save: GameSave }) {
  const today = useWorkday()
  const [openJob, setOpenJob] = useState<JobId | null>(null)
  if (!save.upgrades.includes('plane-workshop')) return null

  const open = JOB_IDS.filter((job) => !isHired(save, job))
  const wages = save.employees.filter((e) => e.on).reduce((sum, e) => sum + JOBS[e.job].wage, 0)
  return (
    <SketchCard title="Staff">
      {save.employees.length > 0 && (
        <>
          <p className="text-base text-pencil">
            {wages > 0 && `Up to ${count(wages, 'coin')} a day. `}Wages are paid at each person's first job of the day, and only on days you
            open the app. No work, no wage.
          </p>
          <ul className="divide-y divide-ink/15">
            {save.employees.map((employee) => (
              <EmployeeRow
                key={employee.job}
                save={save}
                employee={employee}
                today={today}
                open={openJob === employee.job}
                onToggle={() => setOpenJob(openJob === employee.job ? null : employee.job)}
              />
            ))}
          </ul>
          {/* Once there are machines, the Factory card has this with the coins. */}
          {!hasStations(save) && <KeepNotes save={save} />}
        </>
      )}
      {open.length > 0 && (
        <>
          {save.employees.length > 0 && <h3 className="text-xl">Hiring</h3>}
          <ul className="divide-y divide-ink/15">
            {open.map((job) => {
              const { name, about, color, coins, wage, needs } = JOBS[job]
              const locked = !save.upgrades.includes(needs)
              return (
                <li key={job} className="flex items-center gap-2 py-2">
                  <Portrait job={job} color={color} />
                  <span className="flex-1">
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
    </SketchCard>
  )
}

const Portrait = ({ job, color }: { job: JobId; color: string }) => (
  <svg viewBox="-24 -64 48 70" className="scene h-16 w-11 shrink-0" aria-hidden="true">
    <StaffFigure job={job} color={color} mood="working" />
  </svg>
)

function EmployeeRow({ save, employee, today, open, onToggle }: {
  save: GameSave
  employee: Employee
  today: string
  open: boolean
  onToggle: () => void
}) {
  const { job, name, color, on } = employee
  const { mood, text } = staffState(save, employee, today)
  return (
    <li className="py-2">
      <div className="flex items-center gap-2">
        <Portrait job={job} color={color} />
        <span className="flex-1">
          {name}
          <span className="block text-base text-pencil">
            {JOBS[job].name}, {JOBS[job].wage} a day
          </span>
          <span className={`block text-base ${mood === 'unpaid' ? 'bg-sticky px-1' : ''}`}>{text}</span>
        </span>
        <button className="btn" aria-expanded={open} aria-label={`${name} details`} onClick={onToggle}>
          {open ? 'Close' : 'Details'}
        </button>
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          className="check"
          checked={on}
          onChange={(e) => {
            const onDuty = e.target.checked
            void play((s) => setOnDuty(s, job, onDuty))
          }}
        />
        On duty
      </label>
      {open && (
        <div className="grid gap-3 py-1">
          <Behavior job={job} settings={save.staff} />
          <NameField key={name} label="Name" value={name} max={MAX_NAME} onSave={(next) => void play((s) => customizeEmployee(s, job, { name: next }))} />
          <div>
            <p>Color</p>
            <Swatches label={`${name}'s color`} value={color} onPick={(next) => void play((s) => customizeEmployee(s, job, { color: next }))} />
          </div>
        </div>
      )}
    </li>
  )
}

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
