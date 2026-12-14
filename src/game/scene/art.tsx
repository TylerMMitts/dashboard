import { memo } from 'react'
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
