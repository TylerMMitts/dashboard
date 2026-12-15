import { Draggable } from '@fullcalendar/react/interaction'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { dayText, sendToCalendar } from './repo'
import type { InboxItem } from './types'
import { useInbox } from './useClaude'

/**
 * The inbox's open items, ready to drag. On the Calendar tab FullCalendar does the dragging ('calendar'), so items
 * land on a day or a time. Elsewhere ('own') an item can be dropped on any element marked `data-inbox-drop="YYYY-MM-DD"`.
 * Every item also has a button, for anyone who'd rather not drag.
 */
export function InboxTray({ mode, today, hideEmpty = false }: { mode: 'calendar' | 'own'; today: string; hideEmpty?: boolean }) {
  const items = useInbox()?.filter((i) => !i.doneAt)
  // State, not a ref: the list only appears once the inbox has loaded, and dragging must attach then.
  const [list, setList] = useState<HTMLUListElement | null>(null)

  useEffect(() => {
    if (mode !== 'calendar' || !list) return
    const draggable = new Draggable(list, {
      itemSelector: '[data-inbox-id]',
      // Our own live query draws the new task, so FullCalendar shouldn't add one too.
      eventData: (el) => ({ title: el.dataset.title, create: false }),
    })
    return () => draggable.destroy()
  }, [mode, list])

  if (!items || (hideEmpty && items.length === 0)) return null
  if (items.length === 0) return <p className="text-base text-pencil">The inbox is empty. Add things to it on the Claude tab.</p>
  return (
    <>
      <p className="mb-2 text-base text-pencil">
        {mode === 'calendar' ? 'Drag one onto a day or a time.' : "Drag one onto today's tasks."} On a touch screen, hold it for a moment
        first.
      </p>
      <ul ref={setList} className="grid gap-2">
        {items.map((item) => (
          <TrayItem key={item.id} item={item} mode={mode} today={today} />
        ))}
      </ul>
    </>
  )
}

function TrayItem({ item, mode, today }: { item: InboxItem; mode: 'calendar' | 'own'; today: string }) {
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null)
  const sent = item.sentTo && `On the calendar for ${dayText(item.sentTo.date, today)}`

  // Our own dragging, for pages without a calendar. Pointer capture keeps the moves coming even off the handle.
  const press = useRef<{ x: number; y: number; timer: number; ready: boolean } | null>(null)
  const target = (x: number, y: number) => document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-inbox-drop]') ?? null
  function mark(x: number, y: number) {
    document.querySelectorAll('.drop-hover').forEach((el) => el.classList.remove('drop-hover'))
    target(x, y)?.classList.add('drop-hover')
  }
  const own =
    mode === 'own'
      ? {
          onPointerDown(event: PointerEvent<HTMLLIElement>) {
            if ((event.target as Element).closest('button')) return
            try {
              event.currentTarget.setPointerCapture(event.pointerId)
            } catch {
              // Already released; the drag still works while the pointer stays over the page.
            }
            const touch = event.pointerType === 'touch'
            const start = { x: event.clientX, y: event.clientY }
            // Touch needs a short hold, so a swipe still scrolls the page.
            press.current = { ...start, ready: !touch, timer: touch ? window.setTimeout(() => press.current && (press.current.ready = true) && setGhost(start), 350) : 0 }
          },
          onPointerMove(event: PointerEvent<HTMLLIElement>) {
            const p = press.current
            if (!p) return
            const far = Math.hypot(event.clientX - p.x, event.clientY - p.y) > 6
            if (!p.ready) {
              if (far) cancel()
              return
            }
            if (far || ghost) {
              setGhost({ x: event.clientX, y: event.clientY })
              mark(event.clientX, event.clientY)
            }
          },
          onPointerUp(event: PointerEvent<HTMLLIElement>) {
            const drop = ghost && target(event.clientX, event.clientY)
            cancel()
            if (drop?.dataset.inboxDrop) void sendToCalendar(item.id, drop.dataset.inboxDrop).catch((error: unknown) => console.error('Could not add it', error))
          },
          onPointerCancel: () => cancel(),
        }
      : {}
  function cancel() {
    if (press.current) clearTimeout(press.current.timer)
    press.current = null
    setGhost(null)
    document.querySelectorAll('.drop-hover').forEach((el) => el.classList.remove('drop-hover'))
  }

  return (
    <li
      data-inbox-id={item.id}
      data-title={item.title}
      className={`inbox-chip flex cursor-grab items-center gap-2 bg-sticky px-2 py-1 ${mode === 'own' ? 'touch-none' : ''} ${ghost ? 'opacity-50' : ''}`}
      {...own}
    >
      <span aria-hidden="true" className="text-pencil">
        ⠿
      </span>
      <span className="min-w-0 flex-1">
        <span className="block [overflow-wrap:anywhere]">{item.title}</span>
        {sent && <span className="block text-sm text-pencil">{sent}</span>}
      </span>
      <button className="btn shrink-0" aria-label={`Add “${item.title}” to today`} onClick={() => void sendToCalendar(item.id, today)}>
        Today
      </button>
      {ghost && (
        <span className="pointer-events-none fixed z-50 max-w-56 -translate-x-1/2 -translate-y-1/2 bg-sticky px-3 py-1 shadow-lg" style={{ left: ghost.x, top: ghost.y }}>
          {item.title}
        </span>
      )}
    </li>
  )
}
