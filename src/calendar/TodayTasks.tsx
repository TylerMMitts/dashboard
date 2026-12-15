import { useState, type FormEvent } from 'react'
import { DoneCheckbox } from './DoneCheckbox'
import { EventEditor, type EditorTarget } from './EventEditor'
import { formatTime } from './dates'
import { blankFields, createItem } from './repo'
import { useOccurrences, useToday } from './useCalendar'

/** Today's checklist, with a one-line way to add an all-day task. Used on the Dashboard. */
export function TodayTasks() {
  const today = useToday()
  const tasks = useOccurrences(today, today)
  const [title, setTitle] = useState('')
  const [failed, setFailed] = useState(false)
  const [editing, setEditing] = useState<EditorTarget | null>(null)

  async function add(event: FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    try {
      await createItem({ ...blankFields(today), title })
      setTitle('')
      setFailed(false)
    } catch (error) {
      console.error('Could not add the task', error)
      setFailed(true)
    }
  }

  return (
    <>
      {tasks?.length === 0 && <p className="text-pencil">Nothing planned for today.</p>}
      <ul>
        {tasks?.map((task) => (
          <li key={task.key} className={`flex items-center gap-3 ${task.done ? 'is-done' : ''}`}>
            <DoneCheckbox occurrence={task} />
            <button
              className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
              onClick={() => setEditing({ mode: 'edit', item: task.item, day: task.date })}
            >
              <span className="event-title min-w-0 flex-1 [overflow-wrap:anywhere]">{task.item.title}</span>
              {task.item.startTime && (
                <span className="shrink-0 text-base text-pencil">{formatTime(task.item.startTime)}</span>
              )}
              {task.item.canvas?.dueTime && (
                <span className="shrink-0 text-base text-pencil">Canvas, due {formatTime(task.item.canvas.dueTime)}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 flex gap-2">
        <label className="field flex-1">
          <span className="sr-only">New task for today</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a task for today"
            autoComplete="off"
          />
        </label>
        <button className="btn">Add</button>
      </form>
      {failed && (
        <p role="alert" className="mt-2">
          Couldn't save the task. This browser may be blocking storage.
        </p>
      )}
      {editing && <EventEditor target={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
