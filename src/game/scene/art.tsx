import { memo, type ReactNode } from 'react'
import type { JobId, Mood } from '../logic/staff'
import { NOTE_COLORS, STREET_Y, WORLD } from '../logic/world'
import { sketch, toScreen } from './iso'

/** The ground, Milo and sticky notes. Black lines on paper, in scene pixels, positioned by tile. */

const PAPER = 'var(--color-sheet)'

const TUFTS = [
  [1, 2], [2, 7], [1, 5], [11, 2.4], [6, 1], [12, 11], [22, 11], [3, 1], [21, 8], [15, 12.6], [1, 8.6], [10, 12.4], [18, 12], [16, 5], [5, 13],
] as const

export const Ground = memo(function Ground() {
  const { width: w, height: h } = WORLD
  const far = w + 9 // past the side street, where Milo doesn't go
  const curb = STREET_Y - 0.4
  return (
    <g>
      <path d={sketch([[-0.5, -0.5], [far, -0.5], [far, h - 0.5], [-0.5, h - 0.5]], { closed: true, wobble: 5 })} opacity=".5" />
      {/* Main street and side street */}
      <path d={sketch([[-0.5, curb], [w - 0.3, curb], [w - 0.3, -0.5]], { wobble: 4, seed: 2 })} opacity=".6" />
      <path d={sketch([[w + 1.3, -0.5], [w + 1.3, curb], [far, curb]], { wobble: 4, seed: 9 })} opacity=".6" />
      {Array.from({ length: 17 }, (_, i) => (
        <path key={i} d={sketch([[i * 2, 15.7], [i * 2 + 1, 15.7]], { seed: i })} opacity=".35" strokeWidth="2.5" />
      ))}
      {/* Path from the door down to the street */}
      <path d={sketch([[9.6, 6.5], [11.4, 6.6], [11.5, 9.5], [11.4, curb]], { wobble: 5, seed: 3 })} opacity=".3" />
      <path d={sketch([[9.6, 7.5], [10.5, 7.6], [10.5, 9.5], [10.4, curb]], { wobble: 5, seed: 4 })} opacity=".3" />
      {TUFTS.map(([x, y]) => (
        <path key={`${x},${y}`} transform={`translate(${toScreen(x, y).join(' ')})`} d="M-6 0l-2-6M-2 1l0-9M3 0l3-6" opacity=".4" strokeWidth="1.4" />
      ))}
    </g>
  )
})

export function StickyNote({ color }: { color: number }) {
  return (
    <>
      <path d="M-15-1 0-9l15 7L1 7z" fill={NOTE_COLORS[color]} />
      <path d="M-7-1.500l8-4M-2 1.500l8-4" strokeWidth="1.2" opacity=".55" />
    </>
  )
}

/** Feet at the origin. `carrying` is the colors of the notes in his arms. */
export function MiloFigure({ carrying }: { carrying: number[] }) {
  return (
    <>
      <ellipse cx="0" cy="1" rx="12" ry="4.500" fill="currentColor" opacity=".12" stroke="none" />
      <g className="milo-body">
        <path className="milo-leg" d="M0-18-5 0" />
        <path className="milo-leg milo-leg-2" d="M0-18 5 0" />
        <path d="M0-36V-18" />
        {carrying.length > 0 ? (
          <>
            <path d="M0-32l11 5M0-32l5 7 6-1" />
            {carrying.map((color, i) => (
              <path
                key={i}
                d="M5 0l13-.5 2-7-13 .5z"
                transform={`translate(${i % 2} ${-26 - i * 5})`}
                fill={NOTE_COLORS[color]}
                strokeWidth="1.5"
              />
            ))}
          </>
        ) : (
          <path d="M0-32l-8 10M0-32l8 10" />
        )}
        <circle cx="0" cy="-45" r="9.500" fill={PAPER} />
        <path d="M1-47v2M6-47v2M0-41c2 2 5 2 7-.5" strokeWidth="1.8" />
      </g>
    </>
  )
}

/** Hat and tools, drawn over the same stick figure as Milo. */
const OUTFITS: Record<JobId, (color: string) => ReactNode> = {
  // A cap with its peak forward
  runner: (c) => <path d="M-9-49c0-12 18-13 18-1l8 1-1 3-25-1z" fill={c} />,
  // A clerk's visor, and an armful of paper
  folder: (c) => (
    <>
      <path d="M-9-50q9-6 18 0l8 2-8 2q-9-4-18 0z" fill={c} />
      <path d="M4-30l14-2v8l-14 2z" fill="#faf8f2" strokeWidth="1.5" />
    </>
  ),
  // A headscarf, and a half-folded plane
  maker: (c) => (
    <>
      <path d="M-9-47c0-13 18-13 19-2-7-3-12-2-19 2zM-9-48l-6 4 2-7z" fill={c} />
      <path d="M6-26l16-7-9 12-2-5z" fill="#faf8f2" strokeWidth="1.5" />
    </>
  ),
  // Goggles pushed up, and a scarf flying behind
  pilot: (c) => (
    <>
      <path d="M-9-48c0-12 18-12 18-1l-3 1c-5-3-10-3-15 0z" fill="#8a6040" />
      <path d="M1-54a3 3 0 106 0 3 3 0 10-6 0" fill="#c6dbe8" strokeWidth="1.5" />
      <path d="M5-35c-5 2-8 2-11 0l-12-3 3 6 9 1c4 2 8 2 11 0z" fill={c} strokeWidth="1.6" />
    </>
  ),
  // A beret, and a brush
  painter: (c) => (
    <>
      <path d="M-12-50c0-9 20-10 22-2 0 3-7 3-11 3s-11 2-11-1zM-2-58l1-3" fill={c} />
      <path d="M8-22l10-14" strokeWidth="2.4" />
      <path d="M16-34l2 1c3-3 4-6 3-9-3 2-5 4-5 8z" fill={c} strokeWidth="1.4" />
    </>
  ),
}

export function StaffFigure({ job, color, mood, carrying = [] }: { job: JobId; color: string; mood: Mood; carrying?: number[] }) {
  return (
    <>
      <MiloFigure carrying={carrying} />
      <g className="milo-body">
        <path d="M-5-35H5l3 15H-8z" fill={color} strokeWidth="1.8" />
        {carrying.length === 0 && OUTFITS[job](color)}
        {carrying.length > 0 && OUTFITS.runner(color)}
      </g>
      {/* Waiting to be paid. Symmetrical, since the drawing is mirrored when they face left. */}
      {mood === 'unpaid' && (
        <g strokeWidth="1.6">
          <path d="M-14-78h28v15H3l-3 5-3-5h-11z" fill={PAPER} />
          <path d="M-7-70.500v.1M0-70.500v.1M7-70.500v.1" strokeWidth="3.500" />
        </g>
      )}
    </>
  )
}
