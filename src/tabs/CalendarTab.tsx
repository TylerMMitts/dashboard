import FullCalendar, {
  useCalendarController,
  type EventChangeInfo,
  type EventDisplayInfo,
  type EventInput,
} from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import interactionPlugin from '@fullcalendar/react/interaction'
import '@fullcalendar/react/skeleton.css'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import '@fullcalendar/react/themes/classic/palette.css'
import '@fullcalendar/react/themes/classic/theme.css'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import { useMemo, useState } from 'react'
import { DoneCheckbox } from '../calendar/DoneCheckbox'
import { EventEditor, type EditorTarget } from '../calendar/EventEditor'
import { addDays, formatTime, toDay, toTime } from '../calendar/dates'
import { blankFields, updateItem } from '../calendar/repo'
import { CanvasPanel, SyncButton } from '../canvas/CanvasPanel'
import { useCanvasSettings } from '../canvas/useCanvas'
import { InboxTray } from '../claude/InboxTray'
import { sendToCalendar } from '../claude/repo'
import { useInbox } from '../claude/useClaude'
import { useOccurrences, useToday, type OccurrenceWithState } from '../calendar/useCalendar'

const PLUGINS = [dayGridPlugin, timeGridPlugin, interactionPlugin, classicThemePlugin]

const VIEWS = [
  { id: 'dayGridMonth', label: 'Month' },
  { id: 'timeGridWeek', label: 'Week' },
  { id: 'timeGridDay', label: 'Day' },
]

/** Where the user was. Module-level because the tab unmounts whenever another tab is open. */
let lastPlace: { view: string; date: Date } | null = null

function toEventInput(occurrence: OccurrenceWithState): EventInput {
  const { key, item, date } = occurrence
  const once = !item.repeat
  return {
    id: key,
    title: item.title,
    start: item.startTime ? `${date}T${item.startTime}` : date,
    end: item.startTime && item.endTime ? `${date}T${item.endTime}` : undefined,
    allDay: !item.startTime,
    // Dragging one day of a series is ambiguous, so only one-offs move. Series change in the editor.
    startEditable: once,
    durationEditable: once && item.startTime !== null,
    extendedProps: { occurrence },
  }
}

const occurrenceOf = (event: { extendedProps: Record<string, unknown> }) =>
  event.extendedProps.occurrence as OccurrenceWithState

function EventBody({ info }: { info: EventDisplayInfo }) {
  const occurrence = occurrenceOf(info.event)
  const { item, done } = occurrence
  const isMonth = info.view.type === 'dayGridMonth'
  const due = item.canvas?.dueTime
  return (
    <div className={`event-body ${done ? 'is-done' : ''} ${item.canvas ? 'is-canvas' : ''}`}>
      {!isMonth && <DoneCheckbox occurrence={occurrence} disabled={info.isMirror} />}
      <span className="min-w-0">
        {isMonth && done && <span aria-label="Done">✓ </span>}
        <span className="event-title">{item.title}</span>
        {!isMonth && item.startTime && !info.isShort && (
          <span className="block text-sm text-pencil">{info.timeText}</span>
        )}
        {isMonth && item.startTime && <span className="event-time"> {formatTime(item.startTime)}</span>}
        {due && (isMonth ? <span className="event-time"> due {formatTime(due)}</span> : <span className="block text-sm text-pencil">Canvas, due {formatTime(due)}</span>)}
      </span>
    </div>
  )
}

async function saveDrag(info: EventChangeInfo) {
  const { event } = info
  const { item } = occurrenceOf(event)
  const start = event.start!
  const end = event.end
  // Items live within one day, so an event stretched or dropped across midnight snaps back.
  if (!event.allDay && end && toDay(end) !== toDay(start)) return info.revert()
  try {
    await updateItem(item.id, {
      ...item,
      date: toDay(start),
      startTime: event.allDay ? null : toTime(start),
      endTime: event.allDay || !end ? null : toTime(end),
    })
  } catch (error) {
    console.error('Could not save the moved event', error)
    info.revert()
  }
}

export function CalendarTab() {
  const today = useToday()
  const controller = useCalendarController()
  const [initial] = useState(
    () =>
      lastPlace ?? {
        view: window.innerWidth < 640 ? 'timeGridDay' : 'dayGridMonth',
        date: new Date(),
      },
  )
  const [shown, setShown] = useState({ view: initial.view, title: '', from: today, to: today })
  const [editing, setEditing] = useState<EditorTarget | null>(null)

  const canvas = useCanvasSettings()
  // Open while there's something to do there: connecting, or a failed sync to read.
  const canvasOpen = canvas === null || canvas?.lastReport?.ok === false || undefined
  const waiting = useInbox()?.filter((i) => !i.doneAt).length ?? 0
  const occurrences = useOccurrences(shown.from, shown.to)
  const events = useMemo(() => occurrences?.map(toEventInput) ?? [], [occurrences])

  function newEvent() {
    const day = today >= shown.from && today <= shown.to ? today : shown.from
    setEditing({ mode: 'create', fields: blankFields(day) })
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="mr-auto text-3xl sm:text-4xl" aria-live="polite">
          {shown.title || 'Calendar'}
        </h1>
        <div className="flex gap-1.5">
          <button className="btn" aria-label="Earlier" onClick={() => controller.prev()}>
            ←
          </button>
          <button className="btn" onClick={() => controller.today()}>
            Today
          </button>
          <button className="btn" aria-label="Later" onClick={() => controller.next()}>
            →
          </button>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="View">
          {VIEWS.map((view) => (
            <button
              key={view.id}
              className="chip px-3"
              aria-pressed={shown.view === view.id}
              onClick={() => controller.changeView(view.id)}
            >
              {view.label}
            </button>
          ))}
        </div>
        <SyncButton />
        <button className="btn btn-main" onClick={newEvent}>
          New event
        </button>
      </div>

      <div className={waiting > 0 ? 'grid gap-4 lg:grid-cols-[1fr_16rem]' : ''}>
      {waiting > 0 && (
        <details className="sketch bg-sheet p-3 lg:order-2 lg:self-start" open>
          <summary className="min-h-11 cursor-pointer content-center text-xl">Inbox ({waiting})</summary>
          <div className="mt-2">
            <InboxTray mode="calendar" today={today} />
          </div>
        </details>
      )}
      <div className="calendar sketch bg-sheet p-2 sm:p-3">
        <FullCalendar
          controller={controller}
          plugins={PLUGINS}
          headerToolbar={false}
          initialView={initial.view}
          initialDate={initial.date}
          height="100%"
          dayMaxEvents
          nowIndicator
          navLinks
          scrollTime="07:00:00"
          scrollTimeReset={false}
          eventMinHeight={30}
          events={events}
          eventClass="event"
          eventContent={(info) => <EventBody info={info} />}
          datesSet={(info) => {
            // `info.end` is exclusive.
            const to = addDays(toDay(info.end), -1)
            lastPlace = { view: info.view.type, date: controller.getDate() ?? info.start }
            setShown({ view: info.view.type, title: info.view.title, from: toDay(info.start), to })
          }}
          dateClick={(info) =>
            setEditing({
              mode: 'create',
              fields: blankFields(toDay(info.date), info.allDay ? null : toTime(info.date)),
            })
          }
          eventClick={(info) => {
            if ((info.jsEvent.target as Element).closest('.check')) return
            const { item, date } = occurrenceOf(info.event)
            setEditing({ mode: 'edit', item, day: date })
          }}
          eventDrop={saveDrag}
          eventResize={saveDrag}
          droppable
          dropAccept="[data-inbox-id]"
          drop={(info) => {
            const id = info.draggedEl.dataset.inboxId
            if (!id) return
            sendToCalendar(id, toDay(info.date), info.allDay ? null : toTime(info.date)).catch((error: unknown) =>
              console.error('Could not add the inbox item', error),
            )
          }}
        />
      </div>
      </div>
      <details className="sketch mt-4 bg-sheet p-4" open={canvasOpen}>
        <summary className="min-h-11 cursor-pointer content-center text-xl">Canvas</summary>
        <div className="mt-3">
          <CanvasPanel />
        </div>
      </details>

      {editing && <EventEditor target={editing} onClose={() => setEditing(null)} />}
    </>
  )
}
