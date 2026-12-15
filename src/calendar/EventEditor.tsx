import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { formatDay, weekdayOf } from './dates'
import { createItem, deleteItem, updateItem, validate, type ItemFields } from './repo'
import { describeRepeat, fitRepeat, monthlyChoices } from './recurrence'
import type { CalendarItem, DayString, MonthlyRule, Repeat } from './types'

export type EditorTarget =
  | { mode: 'create'; fields: ItemFields }
  /** `day` is the occurrence that was tapped, which may differ from the item's first day. */
  | { mode: 'edit'; item: CalendarItem; day: DayString }

/** Biweekly is just weekly with an interval of 2, but it gets its own entry so people can find it. */
const REPEAT_CHOICES = [
  { id: 'never', label: "Doesn't repeat" },
  { id: 'day', label: 'Daily' },
  { id: 'week', label: 'Weekly' },
  { id: 'biweek', label: 'Every 2 weeks (biweekly)' },
  { id: 'month', label: 'Monthly' },
  { id: 'year', label: 'Yearly' },
] as const
type RepeatChoice = (typeof REPEAT_CHOICES)[number]['id']

function choiceOf(repeat: Repeat | null): RepeatChoice {
  if (!repeat) return 'never'
  return repeat.unit === 'week' && repeat.every === 2 ? 'biweek' : repeat.unit
}

function repeatFor(choice: RepeatChoice, date: DayString, current: Repeat | null): Repeat | null {
  // Keep the weekdays already picked when switching between weekly and biweekly.
  const weekdays = current?.unit === 'week' ? current.weekdays : [weekdayOf(date)]
  switch (choice) {
    case 'never':
      return null
    case 'week':
      return { unit: 'week', every: 1, weekdays }
    case 'biweek':
      return { unit: 'week', every: 2, weekdays }
    case 'month':
      return { unit: 'month', every: 1, by: 'date' }
    default:
      return { unit: choice, every: 1 }
  }
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function EventEditor({ target, onClose }: { target: EditorTarget; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  const [fields, setFields] = useState<ItemFields>(target.mode === 'edit' ? target.item : target.fields)
  const [error, setError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  useEffect(() => {
    dialog.current?.showModal()
    // showModal() focuses the first field, which would pop up a tablet's keyboard over an existing event.
    if (target.mode === 'edit') dialog.current?.focus()
  }, [target.mode])

  const set = (change: Partial<ItemFields>) => {
    setFields((current) => ({ ...current, ...change }))
    setError(null)
  }

  /** Run a write, then close. If storage fails, keep the dialog open so nothing typed is lost. */
  async function commit(write: () => Promise<unknown>) {
    try {
      await write()
      onClose()
    } catch (cause) {
      setError(`Couldn't save the change. ${cause instanceof Error ? cause.message : ''}`)
    }
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const problem = validate(fields)
    if (problem) return setError(problem)
    void commit(() => (target.mode === 'edit' ? updateItem(target.item.id, fields) : createItem(fields)))
  }

  const { repeat } = fields

  function toggleWeekday(day: number) {
    if (repeat?.unit !== 'week') return
    const { weekdays } = repeat
    const next = weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day].sort()
    set({ repeat: { ...repeat, weekdays: next } })
  }

  const wasRepeating = target.mode === 'edit' && target.item.repeat !== null
  const remove = (scope: 'one' | 'future' | 'all') => {
    if (target.mode === 'edit') void commit(() => deleteItem(target.item.id, scope, target.day))
  }

  return (
    <dialog ref={dialog} tabIndex={-1} className="editor" aria-labelledby={headingId} onClose={onClose}>
      <form onSubmit={save} noValidate className="grid gap-4">
        <h2 id={headingId} className="text-3xl">
          {target.mode === 'edit' ? 'Edit event' : 'New event'}
        </h2>

        <label className="field">
          Title
          <input
            autoFocus={target.mode === 'create'}
            value={fields.title}
            onChange={(e) => set({ title: e.target.value })}
            autoComplete="off"
          />
        </label>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <label className="field col-span-2 sm:col-span-1">
            {repeat ? 'Starts on' : 'Date'}
            <input
              type="date"
              value={fields.date}
              onChange={(e) => {
                const date = e.target.value
                set({ date, repeat: date ? fitRepeat(repeat, date) : repeat })
              }}
            />
          </label>
          <label className="field">
            From
            <input
              type="time"
              value={fields.startTime ?? ''}
              onChange={(e) =>
                set(e.target.value ? { startTime: e.target.value } : { startTime: null, endTime: null })
              }
            />
          </label>
          <label className="field">
            To
            <input
              type="time"
              value={fields.endTime ?? ''}
              disabled={!fields.startTime}
              onChange={(e) => set({ endTime: e.target.value || null })}
            />
          </label>
        </div>
        {!fields.startTime && <p className="-mt-2 text-base text-pencil">Leave the times empty for all day.</p>}

        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="field">
            Repeat
            <select
              value={choiceOf(repeat)}
              disabled={!fields.date}
              onChange={(e) => set({ repeat: repeatFor(e.target.value as RepeatChoice, fields.date, repeat) })}
            >
              {REPEAT_CHOICES.map((choice) => (
                <option key={choice.id} value={choice.id}>
                  {choice.label}
                </option>
              ))}
            </select>
          </label>
          {repeat && (
            <label className="field">
              Every how many {repeat.unit}s
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={99}
                value={repeat.every || ''}
                onChange={(e) => set({ repeat: { ...repeat, every: Number(e.target.value) } })}
              />
            </label>
          )}
        </div>

        {repeat?.unit === 'week' && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Repeat on">
            {WEEKDAYS.map((name, day) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-label={name}
                aria-pressed={repeat.weekdays.includes(day)}
                onClick={() => toggleWeekday(day)}
              >
                {name.slice(0, 2)}
              </button>
            ))}
          </div>
        )}

        {repeat?.unit === 'month' && fields.date && (
          <label className="field">
            Which day of the month
            <select
              value={repeat.by}
              onChange={(e) => set({ repeat: { ...repeat, by: e.target.value as MonthlyRule } })}
            >
              {monthlyChoices(fields.date).map((choice) => (
                <option key={choice.by} value={choice.by}>
                  {choice.label}
                </option>
              ))}
            </select>
          </label>
        )}

        {repeat && (
          <label className="field">
            Until (leave empty to repeat forever)
            <input
              type="date"
              value={fields.until ?? ''}
              min={fields.date}
              onChange={(e) => set({ until: e.target.value || null })}
            />
          </label>
        )}

        {repeat && repeat.every >= 1 && fields.date && (repeat.unit !== 'week' || repeat.weekdays.length > 0) && (
          <p className="-mt-2 text-base text-pencil">
            {describeRepeat(fields)}
            {(repeat.unit === 'year' || (repeat.unit === 'month' && repeat.by === 'date')) &&
              Number(fields.date.slice(8)) > 28 &&
              '. Shorter months use their last day.'}
          </p>
        )}

        {target.mode === 'edit' && target.item.canvas && (
          <p className="border-l-4 border-[#4a6f96] bg-[#e3edf7] px-3 py-1 text-base">
            From Canvas{target.item.canvas.course && `, ${target.item.canvas.course}`}. The next sync replaces changes to its title, day and
            details.{' '}
            {target.item.canvas.url && (
              <a className="underline" href={target.item.canvas.url} target="_blank" rel="noopener noreferrer">
                Open it on Canvas
              </a>
            )}
          </p>
        )}
        <label className="field">
          Details
          <textarea rows={2} value={fields.details} onChange={(e) => set({ details: e.target.value })} />
        </label>

        {wasRepeating && !confirmingDelete && (
          <p className="text-base text-pencil">Saving changes every repeat, past and future.</p>
        )}
        {error && (
          <p role="alert" className="border-l-4 border-ink bg-sticky px-3 py-1">
            {error}
          </p>
        )}

        {confirmingDelete && target.mode === 'edit' ? (
          <div className="grid gap-2" role="group" aria-label="Delete">
            <p>
              {wasRepeating
                ? 'Delete which days? Every repeat goes to the Trash. The other two choices are permanent.'
                : 'Move this event to the Trash? You can put it back from the Unfinished tab.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {wasRepeating && (
                <>
                  <button type="button" className="btn" onClick={() => remove('one')}>
                    Only{' '}
                    {formatDay(target.day, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </button>
                  <button type="button" className="btn" onClick={() => remove('future')}>
                    This and later
                  </button>
                </>
              )}
              <button type="button" className="btn" onClick={() => remove('all')}>
                {wasRepeating ? 'Every repeat' : 'Move to Trash'}
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirmingDelete(false)}>
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn btn-main">
              Save
            </button>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            {target.mode === 'edit' && (
              <button type="button" className="btn btn-quiet ml-auto" onClick={() => setConfirmingDelete(true)}>
                Delete…
              </button>
            )}
          </div>
        )}
      </form>
    </dialog>
  )
}
