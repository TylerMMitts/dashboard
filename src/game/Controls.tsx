import { useState } from 'react'
import { PALETTE } from './logic/catalog'

/** Small controls shared by design mode and the planes. */

export function Swatches({ label, value, onPick }: { label: string; value: string; onPick: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {PALETTE.map(([name, color]) => (
        <button
          key={color}
          className="paint-swatch"
          style={{ background: color }}
          title={name}
          aria-label={name}
          aria-pressed={value === color}
          onClick={() => onPick(color)}
        />
      ))}
    </div>
  )
}

/** Saves on Enter or when leaving the field. Give it `key={value}` so it follows outside changes. */
export function NameField({ label, value, max, optional = false, onSave }: {
  label: string
  value: string
  max: number
  /** Whether it may be left blank. */
  optional?: boolean
  onSave: (name: string) => void
}) {
  const [draft, setDraft] = useState(value)
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={draft}
        maxLength={max}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => {
          if (draft === value) return
          if (!optional && draft.trim() === '') return setDraft(value)
          onSave(draft)
        }}
      />
    </label>
  )
}
