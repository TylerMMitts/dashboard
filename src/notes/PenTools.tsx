import type { PenSettings } from './InkLayer'
import { PEN_SIZES } from './ink'

const COLORS = [
  { name: 'Black', value: '#2b2926' },
  { name: 'Blue', value: '#1f5fbf' },
  { name: 'Red', value: '#b8352a' },
  { name: 'Green', value: '#2f7d4f' },
  { name: 'Yellow', value: '#f2c94c' },
  { name: 'White', value: '#f8f6f0' },
]

const TOOLS = [
  { id: 'pen', label: 'Pen' },
  { id: 'highlighter', label: 'Highlighter' },
  { id: 'eraser', label: 'Eraser' },
] as const

export function PenTools({
  pen,
  onPen,
  fingerDraws,
  onFingerDraws,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: {
  pen: PenSettings
  onPen: (pen: PenSettings) => void
  fingerDraws: boolean
  onFingerDraws: (on: boolean) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}) {
  return (
    <div className="contents">
      <div className="flex gap-1.5" role="group" aria-label="Tool">
        {TOOLS.map((tool) => (
          <button
            key={tool.id}
            className="chip px-3"
            aria-pressed={pen.tool === tool.id}
            onClick={() => onPen({ ...pen, tool: tool.id })}
          >
            {tool.label}
          </button>
        ))}
      </div>

      {pen.tool !== 'eraser' && (
        <>
          <div className="flex items-center" role="group" aria-label="Ink color">
            {COLORS.map((color) => (
              <button
                key={color.value}
                className="ink-dot"
                aria-label={color.name}
                aria-pressed={pen.color === color.value}
                onClick={() => onPen({ ...pen, color: color.value })}
              >
                <span style={{ background: color.value }} />
              </button>
            ))}
            <input
              type="color"
              className="swatch ml-1"
              aria-label="Other ink color"
              value={pen.color}
              onChange={(e) => onPen({ ...pen, color: e.target.value })}
            />
          </div>
          <div className="flex" role="group" aria-label="Thickness">
            {PEN_SIZES.map((size, i) => (
              <button
                key={size.label}
                className="ink-dot"
                aria-label={size.label}
                aria-pressed={pen.size === i}
                onClick={() => onPen({ ...pen, size: i })}
              >
                <span style={{ width: 6 + i * 6, height: 6 + i * 6, background: 'var(--color-ink)' }} />
              </button>
            ))}
          </div>
        </>
      )}

      <div className="flex gap-1.5">
        <button className="btn" disabled={!canUndo} onClick={onUndo}>
          Undo
        </button>
        <button className="btn" disabled={!canRedo} onClick={onRedo}>
          Redo
        </button>
      </div>

      <label className="flex min-h-11 cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          className="check"
          checked={fingerDraws}
          onChange={(e) => onFingerDraws(e.target.checked)}
        />
        Draw with finger
      </label>
    </div>
  )
}
