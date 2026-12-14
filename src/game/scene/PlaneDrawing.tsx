import { memo, type ReactNode } from 'react'
import type { PlaneMark } from '../logic/catalog'
import type { Plane } from '../logic/types'
import { toScreen } from './iso'
import { At, Disc, Face, Line } from './shapes'

const MARKS: Record<PlaneMark, ReactNode> = {
  None: null,
  Stripe: <path d="M-4-11h8v22h-8z" />,
  Star: <path d="M0-9 2.500-3 9-2.500 4 1.500 5.500 8 0 4.500-5.500 8-4 1.500-9-2.500-2.500-3z" />,
  Heart: <path d="M0 8C-13-2-6-10 0-4 6-10 13-2 0 8z" />,
  Dots: <path d="M-7-5a3 3 0 106 0 3 3 0 10-6 0M2-3a3 3 0 106 0 3 3 0 10-6 0M-4 5a3 3 0 106 0 3 3 0 10-6 0" />,
  Leaf: <path d="M-8 6C-9-6 1-10 9-8 9 3 2 9-8 6zM-8 6 4-4" />,
  Bolt: <path d="M2-10-6 2h5l-3 8L6-2H1z" />,
}

/**
 * A plane whose shape follows its upgrades, nose toward +x, wheels at the origin. Each of the six
 * tracks changes its own part of the drawing, so two planes can be told apart at a glance:
 * capacity → hull size and one hatch per parcel; lift → keel, struts, second wing; range → wingspan;
 * speed → nose and fins; fuel → what drives it; landing → what it lands on.
 */
export const PlaneDrawing = memo(function PlaneDrawing({ plane }: { plane: Pick<Plane, 'parts' | 'paint'> }) {
  const { capacity, lift, range, speed, fuel, landing } = plane.parts
  const { body, trim, mark } = plane.paint

  const base = [0.06, 0.11, 0.17, 0.23, 0.3, 0.17][landing]!
  const half = 0.5 + capacity * 0.055 // hull length
  const side = 0.1 + capacity * 0.02 // hull width
  const tall = 0.17 + capacity * 0.04
  const top = base + tall
  const shoulder = half * 0.5
  const nose = half + 0.12 + speed * 0.07

  const span = 0.42 + range * 0.12
  const sweep = [0.1, 0.14, 0.14, 0.18, 0.42, 0.34][range]!
  const tip = [0.1, 0.14, 0.16, 0.16, 0.12, 0.18][range]!

  /** `dir` is 1 for the wing near the viewer, -1 for the far one. */
  const wing = (dir: 1 | -1, z: number, fill: string) => {
    const root = side * dir
    const end = (side + span) * dir
    const front = 0.26 - sweep
    return (
      <>
        <Face width={1.7} fill={fill} points={[[0.26, root, z], [front, end, z + 0.05], [front - tip, end, z + 0.05], [-0.3, root, z]]} />
        {lift >= 5 &&
          [0.35, 0.65].map((t) => (
            <Line key={t} width={1} opacity={0.6} points={[[0.26 - sweep * t, root + (end - root) * t, z + 0.02], [-0.3 + (front - tip + 0.3) * t, root + (end - root) * t, z + 0.02]]} />
          ))}
        {range >= 2 && (
          <Face width={1.3} fill={trim} points={[[front + sweep * 0.15, end - 0.12 * dir, z + 0.05], [front, end, z + 0.05], [front - tip, end, z + 0.05], [front - tip - 0.02, end - 0.12 * dir, z + 0.05]]} />
        )}
        {range >= 3 && <Face width={1.4} fill={trim} points={[[front, end, z + 0.05], [front - tip, end, z + 0.05], [front - tip - 0.05, end, z + 0.25]]} />}
      </>
    )
  }

  const fin = (y: number, height: number) => (
    <Face width={1.6} fill={trim} points={[[-half + 0.34, y, top], [-half, y, top], [-half - 0.07, y, top + height]]} />
  )

  const gear = (dir: 1 | -1) => {
    const y = (side + 0.06) * dir
    if (landing === 5) {
      return <Face width={1.5} fill={trim} points={[[-0.4, y, 0.02], [0.42, y, 0.02], [0.55, y, 0.12], [-0.4, y, 0.12]]} />
    }
    if (landing <= 1) return landing === 1 && <Line width={1.8} points={[[-0.22, y, base], [-0.22, y, 0], [0.28, y, 0], [0.34, y, 0.05]]} />
    const r = landing === 2 ? 2.6 : 4.2
    return [-0.24, 0.24].map((x) => (
      <g key={x}>
        {landing === 4 && <At x={x} y={y}><path d="M0-4l3-1.500-5-2 5-2-4-1.500" strokeWidth="1.4" /></At>}
        <At x={x} y={y}><circle cy={-r} r={r} fill="#55504a" strokeWidth="1.2" /></At>
      </g>
    ))
  }

  const upper = top + 0.3 // height of the second wing
  const [markX, markY] = toScreen(-0.02 - sweep * 0.5, side + span * 0.5, (lift >= 4 ? upper : top) + 0.03)

  return (
    <g strokeWidth="1.6">
      {/* Far side first */}
      {gear(-1)}
      {wing(-1, top - 0.04, body)}

      {/* What drives it, behind the tail */}
      {fuel === 0 && (
        <At x={-half - 0.04} y={0} z={base + tall * 0.6}>
          <path className="plane-flame" d="M0 0c-9 3-13-1-15-5 5 1 5-3 8-5s7 2 7 10z" fill="#f2b84c" strokeWidth="1.2" />
        </At>
      )}
      {speed === 5 && (
        <At x={-half} y={side} z={base + tall * 0.5}>
          <path d="M-4-2l-9-5M-4 2l-13-5M-3 6-13 1" strokeWidth="1.3" opacity=".6" />
        </At>
      )}

      {/* Hull */}
      <Face fill={body} shade={0.07} points={[[-half, side, top], [shoulder, side, top], [shoulder, side, base], [-half + 0.1, side, base]]} />
      <Face fill={speed >= 1 ? trim : body} shade={0.14} points={[[shoulder, side, top], [nose, 0, top - tall * 0.3], [shoulder, side, base]]} />
      <Face fill={body} points={[[-half, -side, top], [-half, side, top], [shoulder, side, top], [nose, 0, top - tall * 0.3], [shoulder, -side, top]]} />
      {/* Creased spine, then a cardboard keel along the bottom */}
      {lift >= 1 && <Face width={1.3} fill={trim} points={[[-half, 0, top], [shoulder, 0, top + 0.02], [nose, 0, top - tall * 0.3], [0, 0, top + 0.12], [-half, 0, top + 0.12]]} />}
      {lift >= 2 && (
        <Face width={1.3} fill="#c99a6c" points={[[-half - 0.04, side + 0.02, base + tall * 0.3], [shoulder + 0.1, side + 0.02, base + tall * 0.3], [shoulder, side + 0.02, base - 0.05], [-half + 0.06, side + 0.02, base - 0.05]]} />
      )}
      {/* One hatch for each parcel it holds */}
      {Array.from({ length: capacity + 1 }, (_, i) => {
        const step = (half + shoulder - 0.16) / (capacity + 1)
        const a = -half + 0.12 + i * step
        return (
          <Face
            key={i}
            width={1.1}
            fill={trim}
            points={[[a, side, base + tall * 0.25], [a + step * 0.65, side, base + tall * 0.25], [a + step * 0.65, side, top - tall * 0.22], [a, side, top - tall * 0.22]]}
          />
        )
      })}

      {speed === 3 && fin(0, 0.36)}
      {speed >= 4 && fin(-side, 0.36)}

      {/* On deck */}
      {fuel === 1 && <Line width={2.4} points={[[-half + 0.06, 0, top + 0.03], [0, 0, top + 0.09], [shoulder, 0, top + 0.03]]} />}
      {fuel === 2 && (
        <At x={-half * 0.45} z={top}>
          <path d="M0 0v-8M-7-12c0-5 7-4 7 0 0-4 7-5 7 0s-7 4-7 0c0 4-7 5-7 0z" fill={trim} strokeWidth="1.4" />
        </At>
      )}

      {/* Second wing, held up by struts */}
      {wing(1, top - 0.04, body)}
      {lift === 3 && (
        <>
          {([1, -1] as const).map((dir) => (
            <Line key={dir} width={1.4} points={[[0, 0, top + 0.4], [-sweep * 0.7, (side + span * 0.75) * dir, top]]} />
          ))}
          <Line width={3} points={[[0, 0, top], [0, 0, top + 0.42]]} />
        </>
      )}
      {lift >= 4 && (
        <>
          {wing(-1, upper, body)}
          {[0.25, 0.7].flatMap((t) =>
            ([-1, 1] as const).map((dir) => (
              <Line key={`${t}${dir}`} width={1.5} points={[[-sweep * t, (side + span * t) * dir, top], [-sweep * t, (side + span * t) * dir, upper]]} />
            )),
          )}
          <Face width={1.6} fill={body} points={[[0.26, -side, upper], [0.26, side, upper], [-0.3, side, upper], [-0.3, -side, upper]]} />
          {wing(1, upper, body)}
        </>
      )}
      {/* Sun panel, on whichever wing is on top */}
      {fuel === 5 && (
        <Face width={1.2} fill="#5f86ab" points={[[-half + 0.14, -side * 0.8, (lift >= 4 ? upper : top) + 0.04], [-half + 0.14, side * 0.8, (lift >= 4 ? upper : top) + 0.04], [0.1, side * 0.8, (lift >= 4 ? upper : top) + 0.04], [0.1, -side * 0.8, (lift >= 4 ? upper : top) + 0.04]]} />
      )}
      {speed >= 4 && fin(side, 0.36)}
      <g transform={`matrix(.62 .31 -.62 .31 ${markX} ${markY})`} fill={trim} strokeWidth="1.6">
        {MARKS[mark]}
      </g>

      {gear(1)}
      {landing === 0 && <Line width={2.2} points={[[-0.25, 0.05, 0], [0.3, 0.05, 0]]} />}
      {fuel >= 3 && (
        <At x={nose} z={top - tall * 0.3}>
          <g className="plane-propeller">
            <ellipse cy={fuel === 3 ? -6 : -9} rx="2.4" ry={fuel === 3 ? 6 : 9} fill="#c99a6c" strokeWidth="1.2" />
            <ellipse cy={fuel === 3 ? 6 : 9} rx="2.4" ry={fuel === 3 ? 6 : 9} fill="#c99a6c" strokeWidth="1.2" />
          </g>
          <circle r="2" fill="currentColor" />
        </At>
      )}
    </g>
  )
})

/** A soft shadow, for planes standing on the ground. */
export const PlaneShadow = () => (
  <g opacity=".1" stroke="none">
    <Disc r={0.75} fill="currentColor" />
  </g>
)
