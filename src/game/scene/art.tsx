import { memo } from 'react'
import type { UpgradeId } from '../logic/catalog'
import { NOTE_COLORS, SHOP, WORLD } from '../logic/world'
import { sketch, toScreen } from './iso'

/**
 * All the drawings. Black lines on paper; color only on notes and things the player has bought.
 * Every piece draws itself in scene pixels, positioned by tile.
 */

const PAPER = 'var(--color-sheet)'
const at = (x: number, y: number, z = 0) => `translate(${toScreen(x, y, z).join(' ')})`

const TUFTS = [
  [1, 2], [2, 9], [1, 6], [10, 1], [17, 2], [15, 1], [9, 9], [17, 9], [3, 1], [7, 1], [12, 9.6], [0.4, 10], [6, 9.5],
] as const

export const Ground = memo(function Ground() {
  const { width: w, height: h } = WORLD
  const far = w + 7 // past the side street, where Milo doesn't go
  return (
    <g>
      <path d={sketch([[-0.5, -0.5], [far, -0.5], [far, h - 0.5], [-0.5, h - 0.5]], { closed: true, wobble: 5 })} opacity=".5" />
      {/* Street along the front, and the path from the door down to it */}
      <path d={sketch([[-0.5, 10.6], [17.7, 10.6], [17.7, -0.5]], { wobble: 4, seed: 2 })} opacity=".6" />
      <path d={sketch([[19.2, -0.5], [19.2, 10.6], [far, 10.6]], { wobble: 4, seed: 9 })} opacity=".6" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={sketch([[i * 2, 12.1], [i * 2 + 1, 12.1]], { seed: i })} opacity=".35" strokeWidth="2.5" />
      ))}
      <path d={sketch([[7.6, 4.5], [9.4, 4.6], [9.5, 7.5], [9.4, 10.5]], { wobble: 5, seed: 3 })} opacity=".3" />
      <path d={sketch([[7.6, 5.5], [8.5, 5.6], [8.5, 7.5], [8.4, 10.5]], { wobble: 5, seed: 4 })} opacity=".3" />
      {TUFTS.map(([x, y]) => (
        <path key={`${x},${y}`} transform={at(x, y)} d="M-6 0l-2-6M-2 1l0-9M3 0l3-6" opacity=".4" strokeWidth="1.4" />
      ))}
    </g>
  )
})

const { x0, y0, x1, y1 } = SHOP
const WALL = 2.1
const EAVE = 0.45
const ridgeY = (y0 + y1) / 2 - 0.5
const top = WALL + 1.7
/** Shop edges sit half a tile out from tile centers. */
const [L, R, B, F] = [x0 - 0.5, x1 - 0.5, y0 - 0.5, y1 - 0.5]

/**
 * The shop. Walls and roof are separate groups so step 7 can fade `shop-cutaway` and `shop-roof` to
 * show the inside.
 */
export const Shop = memo(function Shop({
  upgrades,
  walls = PAPER,
  roof = PAPER,
}: {
  upgrades: UpgradeId[]
  walls?: string
  roof?: string
}) {
  const open = upgrades.includes('open-sign')
  const awning = upgrades.includes('awning')
  return (
    <g>
      <g className="shop-cutaway">
        <path fill={walls} d={sketch([[L, F, 0], [R, F, 0], [R, F, WALL], [L, F, WALL]], { closed: true })} />
        <path fill={walls} d={sketch([[R, F, 0], [R, B, 0], [R, B, WALL], [R, F, WALL]], { closed: true, seed: 2 })} />
        {/* Shop window */}
        <path fill={PAPER} d={sketch([[4.2, F, 0.6], [6.6, F, 0.6], [6.6, F, 1.5], [4.2, F, 1.5]], { closed: true, seed: 5 })} />
        <path d={sketch([[5.4, F, 0.6], [5.4, F, 1.5]])} strokeWidth="1.4" />
        <path d={sketch([[4.5, F, 1.2], [4.8, F, 1.4]])} strokeWidth="1.2" opacity=".6" />
        {/* Door */}
        <path d={sketch([[R, 5.5, 0], [R, 5.5, 1.55], [R, 4.5, 1.55], [R, 4.5, 0]], { seed: 6 })} />
        <circle cx={toScreen(R, 4.7, 0.75)[0]} cy={toScreen(R, 4.7, 0.75)[1]} r="1.8" fill="currentColor" />
        {open && (
          <g>
            <path
              fill="#d9634c"
              d={sketch([[R, 5.35, 1.05], [R, 4.65, 1.05], [R, 4.65, 1.4], [R, 5.35, 1.4]], { closed: true })}
            />
            <text transform={`translate(${toScreen(R, 5.27, 1.14).join(' ')}) skewY(-26.5)`} className="open-sign">
              OPEN
            </text>
          </g>
        )}
        {awning &&
          Array.from({ length: 6 }, (_, i) => {
            const a = 3.9 + i * 0.5
            return (
              <path
                key={i}
                fill={i % 2 ? PAPER : '#e58a76'}
                d={sketch([[a, F, 1.85], [a + 0.5, F, 1.85], [a + 0.5, F + 0.7, 1.5], [a, F + 0.7, 1.5]], { closed: true, wobble: 1, seed: i })}
              />
            )
          })}
      </g>
      <g className="shop-roof">
        <path
          fill={roof}
          d={sketch([[L - EAVE, F + EAVE, WALL], [R + EAVE, F + EAVE, WALL], [R - 1, ridgeY, top], [L + 1, ridgeY, top]], { closed: true, wobble: 2.5 })}
        />
        <path
          fill={roof}
          d={sketch([[R + EAVE, F + EAVE, WALL], [R + EAVE, B - EAVE, WALL], [R - 1, ridgeY, top]], { closed: true, wobble: 2.5, seed: 8 })}
        />
        {[0.2, 0.4, 0.6, 0.8].map((t) => (
          <path
            key={t}
            d={sketch([
              [L - EAVE + t * (R - L + 2 * EAVE), F + EAVE, WALL],
              [L + 1 + t * (R - L - 2), ridgeY, top],
            ], { wobble: 3, seed: t * 10 })}
            strokeWidth="1.2"
            opacity=".45"
          />
        ))}
      </g>
    </g>
  )
})

export const FlowerPot = () => (
  <g transform={at(8, 4)}>
    <path d="M0-12c-1-6 1-11 0-17M0-16c-5-1-7-5-8-9M0-16c5-1 7-4 9-9" stroke="#4d8058" />
    <circle cx="0" cy="-31" r="4.500" fill="#e58a76" />
    <circle cx="-9" cy="-27" r="4" fill="#f2c94c" />
    <circle cx="10" cy="-27" r="4" fill="#b99be0" />
    <path d="M-8-13l16-.5-3 15-10 .5z" fill="#cf8457" />
  </g>
)

export const Bench = () => (
  <g>
    <path d={sketch([[4.7, 7.8, 0], [4.7, 7.8, 0.9]])} />
    <path d={sketch([[6.3, 7.8, 0], [6.3, 7.8, 0.9]])} />
    <path fill="#b98a5e" d={sketch([[4.6, 7.8, 0.6], [6.4, 7.8, 0.6], [6.4, 7.8, 0.95], [4.6, 7.8, 0.95]], { closed: true })} />
    <path fill="#c99a6c" d={sketch([[4.6, 7.8, 0.4], [6.4, 7.8, 0.4], [6.4, 8.3, 0.4], [4.6, 8.3, 0.4]], { closed: true })} />
    <path d={sketch([[4.7, 8.3, 0], [4.7, 8.3, 0.4]])} />
    <path d={sketch([[6.3, 8.3, 0], [6.3, 8.3, 0.4]])} />
  </g>
)

export const StreetLamp = () => (
  <g transform={at(13, 10)}>
    <circle cy="-92" r="30" fill="#f6d76b" opacity=".22" stroke="none" />
    <path d="M-7 1l14-.5M0 0c1-28-1-55 .5-80" />
    <path d="M-7-82l14-.5 3-18-20 .5z" fill="#f6d76b" />
    <path d="M-11-100c6-7 16-7 22 0" />
  </g>
)

export function StickyNote({ color, x = 0, y = 0 }: { color: number; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-15-1 0-9l15 7L1 7z" fill={NOTE_COLORS[color]} />
      <path d="M-7-1.500l8-4M-2 1.500l8-4" strokeWidth="1.2" opacity=".55" />
    </g>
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

/** A paper plane that takes off from the door, once, then is gone. */
export const DepartingPlane = () => (
  <g transform={at(8, 5, 1.2)}>
    <path className="departing-plane" d="M0 0l34-16-11 26-6-9zM34-16 17 1" fill={PAPER} />
  </g>
)
