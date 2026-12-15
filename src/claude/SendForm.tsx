import { useState, type FormEvent } from 'react'
import { useToday } from '../calendar/useCalendar'
import { sendToCalendar } from './repo'

/** Picks a day, and optionally a time, for a task made from an inbox item or a chat. */
export function SendForm({ id, onDone }: { id: string; onDone: () => void }) {
  const today = useToday()
  const [date, setDate] = useState(today)
  const [time, setTime] = useState('')
  const [failed, setFailed] = useState(false)

  async function send(event: FormEvent) {
    event.preventDefault()
    try {
      await sendToCalendar(id, date, time || null)
      onDone()
    } catch (error) {
      console.error('Could not add it to the calendar', error)
      setFailed(true)
    }
  }

  return (
    <form onSubmit={send} className="mt-2 flex flex-wrap items-end gap-2 bg-paper p-2">
      <label className="field">
        <span>Day</span>
        <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="field">
        <span>Time (optional)</span>
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      </label>
      <button className="btn btn-main">Add to calendar</button>
      <button type="button" className="btn" onClick={onDone}>
        Cancel
      </button>
      {failed && (
        <p role="alert" className="basis-full">
          Couldn't save the task. This browser may be blocking storage.
        </p>
      )}
    </form>
  )
}
