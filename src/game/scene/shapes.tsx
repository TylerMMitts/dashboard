import type { ReactNode } from 'react'
import { sketch, toScreen } from './iso'

/** Building blocks for drawings, in tiles. The viewer sees the top, the +y side (front) and the +x side. */

type Range = [from: number, to: number]
type P3 = [x: number, y: number, z?: number]

/** A filled, hand-drawn polygon. `shade` darkens it, for sides facing away from the light. */
export function Face({ points, fill, shade = 0, width }: { points: P3[]; fill: string; shade?: number; width?: number }) {
  const d = sketch(points, { closed: true, wobble: 0.8 })
  return (
    <>
      <path d={d} fill={fill} strokeWidth={width} />
      {shade > 0 && <path d={d} fill="#2b2926" fillOpacity={shade} stroke="none" />}
    </>
  )
}

export function Line({ points, width, opacity }: { points: P3[]; width?: number; opacity?: number }) {
  return <path d={sketch(points, { wobble: 0.6 })} strokeWidth={width} opacity={opacity} />
}

export function Box({ x, y, z, fill, width = 1.8 }: { x: Range; y: Range; z: Range; fill: string; width?: number }) {
  return (
    <>
      <Face width={width} fill={fill} shade={0.06} points={[[x[0], y[1], z[0]], [x[1], y[1], z[0]], [x[1], y[1], z[1]], [x[0], y[1], z[1]]]} />
      <Face width={width} fill={fill} shade={0.16} points={[[x[1], y[1], z[0]], [x[1], y[0], z[0]], [x[1], y[0], z[1]], [x[1], y[1], z[1]]]} />
      <Face width={width} fill={fill} points={[[x[0], y[1], z[1]], [x[1], y[1], z[1]], [x[1], y[0], z[1]], [x[0], y[0], z[1]]]} />
    </>
  )
}

/** Four thin legs, for tables and chairs. */
export const Legs = ({ x, y, top }: { x: Range; y: Range; top: number }) => (
  <>
    {([[x[0], y[0]], [x[1], y[0]], [x[0], y[1]], [x[1], y[1]]] as const).map(([a, b]) => (
      <Line key={`${a},${b}`} points={[[a, b, 0], [a, b, top]]} width={2} />
    ))}
  </>
)

/** Circles on the ground look like ellipses twice as wide as they are tall. */
export function Disc({ x = 0, y = 0, z = 0, r, fill, width }: { x?: number; y?: number; z?: number; r: number; fill: string; width?: number }) {
  const [cx, cy] = toScreen(x, y, z)
  return <ellipse cx={cx} cy={cy} rx={r * 48} ry={r * 24} fill={fill} strokeWidth={width} />
}

export function Drum({ x = 0, y = 0, z, r, fill }: { x?: number; y?: number; z: Range; r: number; fill: string }) {
  const [cx, bottom] = toScreen(x, y, z[0])
  const top = toScreen(x, y, z[1])[1]
  const [rx, ry] = [r * 48, r * 24]
  const body = `M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}`
  return (
    <>
      <path d={body} fill={fill} />
      <path d={body} fill="#2b2926" fillOpacity=".1" stroke="none" />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill={fill} />
    </>
  )
}

/** Places children, drawn in screen pixels, at a tile position. */
export const At = ({ x = 0, y = 0, z = 0, children }: { x?: number; y?: number; z?: number; children: ReactNode }) => (
  <g transform={`translate(${toScreen(x, y, z).join(' ')})`}>{children}</g>
)

/** Text painted on a wall: `front` runs along x, `side` runs along y. */
export function WallText({ at, wall, size = 11, centered, children }: { at: [number, number, number]; wall: 'front' | 'side'; size?: number; centered?: boolean; children: ReactNode }) {
  return (
    <text
      textAnchor={centered ? 'middle' : undefined}
      transform={`translate(${toScreen(...at).join(' ')}) skewY(${wall === 'front' ? 26.5 : -26.5})`}
      className="wall-text"
      fontSize={size}
    >
      {children}
    </text>
  )
}
