import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { parseDay } from './dates'
import { createItem, deleteItem, updateItem, validate, type ItemFields } from './repo'
import { repeats } from './recurrence'
import type { CalendarItem, DayString } from './types'

export type EditorTarget =
  | { mode: 'create'; fields: ItemFields }
  /** `day` is the occurrence that was tapped, which may differ from the item's first day. */
  | { mode: 'edit'; item: CalendarItem; day: DayString }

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

  function toggleWeekday(day: number) {
    const on = fields.weekdays.includes(day)
    set({ weekdays: on ? fields.weekdays.filter((d) => d !== day) : [...fields.weekdays, day].sort() })
  }

  const wasRepeating = target.mode === 'edit' && repeats(target.item)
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
            {repeats(fields) ? 'Starts on' : 'Date'}
            <input type="date" value={fields.date} onChange={(e) => set({ date: e.target.value })} />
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

        <fieldset>
          <legend className="mb-1">Repeat every</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEKDAYS.map((name, day) => (
              <button
                key={name}
                type="button"
                className="chip"
                aria-label={name}
                aria-pressed={fields.weekdays.includes(day)}
                onClick={() => toggleWeekday(day)}
              >
                {name.slice(0, 2)}
              </button>
            ))}
          </div>
        </fieldset>

        {repeats(fields) && (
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
                ? `Delete "${target.item.title}"? This can't be undone.`
                : "Delete this event? This can't be undone."}
            </p>
            <div className="flex flex-wrap gap-2">
              {wasRepeating && (
                <>
                  <button type="button" className="btn" onClick={() => remove('one')}>
                    Only{' '}
                    {parseDay(target.day).toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </button>
                  <button type="button" className="btn" onClick={() => remove('future')}>
                    This and later
                  </button>
                </>
              )}
              <button type="button" className="btn" onClick={() => remove('all')}>
                {wasRepeating ? 'Every repeat' : 'Delete'}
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
