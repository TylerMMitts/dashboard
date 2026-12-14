import { setDone } from './repo'
import type { OccurrenceWithState } from './useCalendar'

/** Hand-drawn checkbox for one occurrence. CSS pads its tap area beyond the visible box. */
export function DoneCheckbox({ occurrence, disabled }: { occurrence: OccurrenceWithState; disabled?: boolean }) {
  const { item, date, done } = occurrence
  return (
    <input
      type="checkbox"
      className="check"
      aria-label={`Done: ${item.title}`}
      checked={done}
      disabled={disabled}
      onChange={(event) => void setDone(item, date, event.target.checked)}
    />
  )
}
