import { useState } from 'react'
import { DoneCheckbox } from '../calendar/DoneCheckbox'
import { formatDay } from '../calendar/dates'
import { describeRepeat } from '../calendar/recurrence'
import { emptyTrash, restoreItem, trashItems, updateItem } from '../calendar/repo'
import { useToday, useTrash, useUnfinished } from '../calendar/useCalendar'
import { SketchCard } from '../ui/SketchCard'

const DAY_FORMAT = { weekday: 'short', month: 'short', day: 'numeric' } as const

/** One-off tasks whose day passed without a tick, and the Trash they can be thrown into. */
export function UnfinishedTab() {
  const today = useToday()
  const unfinished = useUnfinished(today)
  const trash = useTrash()
  const [confirmingEmpty, setConfirmingEmpty] = useState(false)

  return (
    <>
      <h1 className="mb-6 text-4xl">Unfinished</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <SketchCard title="From past days">
          {unfinished?.length === 0 && <p className="text-pencil">Nothing left over. All caught up!</p>}
          <ul className="divide-y divide-ink/15">
            {unfinished?.map((task) => (
              <li key={task.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <DoneCheckbox occurrence={task} />
                <span className="min-w-40 flex-1 [overflow-wrap:anywhere]">
                  {task.item.title}
                  <span className="block text-base text-pencil">{formatDay(task.date, DAY_FORMAT)}</span>
                </span>
                <span className="flex gap-1.5">
                  <button
                    className="btn"
                    aria-label={`Do today: ${task.item.title}`}
                    onClick={() => void updateItem(task.item.id, { ...task.item, date: today })}
                  >
                    Do today
                  </button>
                  <button
                    className="btn"
                    aria-label={`Throw away: ${task.item.title}`}
                    onClick={() => void trashItems([task.item.id])}
                  >
                    Throw away
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {unfinished && unfinished.length > 1 && (
            <button
              className="btn btn-quiet mt-3"
              onClick={() => void trashItems(unfinished.map((task) => task.item.id))}
            >
              Throw away all {unfinished.length}
            </button>
          )}
        </SketchCard>

        <SketchCard title="Trash">
          {trash?.length === 0 && <p className="text-pencil">The Trash is empty.</p>}
          <ul className="divide-y divide-ink/15">
            {trash?.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  {item.title}
                  <span className="block text-base text-pencil">
                    {item.repeat ? describeRepeat(item) : formatDay(item.date, DAY_FORMAT)}
                  </span>
                </span>
                <button
                  className="btn"
                  aria-label={`Put back: ${item.title}`}
                  onClick={() => void restoreItem(item.id)}
                >
                  Put back
                </button>
              </li>
            ))}
          </ul>
          {trash && trash.length > 0 && !confirmingEmpty && (
            <button className="btn btn-quiet mt-3" onClick={() => setConfirmingEmpty(true)}>
              Empty Trash…
            </button>
          )}
          {trash && trash.length > 0 && confirmingEmpty && (
            <div className="mt-3" role="group" aria-label="Empty Trash">
              <p className="mb-2">Delete everything in the Trash for good?</p>
              <div className="flex flex-wrap gap-2">
                <button
                  className="btn btn-main"
                  onClick={() => void emptyTrash().then(() => setConfirmingEmpty(false))}
                >
                  Empty Trash
                </button>
                <button className="btn" onClick={() => setConfirmingEmpty(false)}>
                  Keep it
                </button>
              </div>
            </div>
          )}
        </SketchCard>
      </div>
    </>
  )
}
