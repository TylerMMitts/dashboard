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
export function NameField({ label, value, max, onSave }: { label: string; value: string; max: number; onSave: (name: string) => void }) {
  const [draft, setDraft] = useState(value)
  return (
    <label className="block">
      <span className="block">{label}</span>
      <input
        className="field w-full"
        value={draft}
        maxLength={max}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => draft !== value && onSave(draft)}
      />
    </label>
  )
}
