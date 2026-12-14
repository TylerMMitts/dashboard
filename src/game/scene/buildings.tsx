import { memo, type ReactNode } from 'react'
import type { UpgradeId } from '../logic/catalog'
import { ACROSS, FOOTPRINTS, PET_SHOP_LOT } from '../logic/world'
import { sketch, toScreen } from './iso'

/** Every building except Milo's shop. Edges sit half a tile out from tile centers, as in art.tsx. */

const PAPER = 'var(--color-sheet)'

interface Walls {
  x0: number
  y0: number
  x1: number
  y1: number
}

function wallsOf(id: UpgradeId): Walls {
  const f = FOOTPRINTS[id]!
  // Slightly inside its tiles, so neighbors never touch.
  return { x0: f.x - 0.4, y0: f.y - 0.4, x1: f.x + f.w - 0.6, y1: f.y + f.d - 0.6 }
}

/** The two walls that face the viewer. */
function TwoWalls({ x0, y0, x1, y1, h, fill = PAPER }: Walls & { h: number; fill?: string }) {
  return (
    <>
      <path fill={fill} d={sketch([[x0, y1, 0], [x1, y1, 0], [x1, y1, h], [x0, y1, h]], { closed: true })} />
      <path fill={fill} d={sketch([[x1, y1, 0], [x1, y0, 0], [x1, y0, h], [x1, y1, h]], { closed: true, seed: 2 })} />
    </>
  )
}

const FlatRoof = ({ x0, y0, x1, y1, h, fill = PAPER }: Walls & { h: number; fill?: string }) => (
  <path fill={fill} d={sketch([[x0, y1, h], [x1, y1, h], [x1, y0, h], [x0, y0, h]], { closed: true, seed: 3 })} />
)

/** Text painted on a wall: `front` runs along x, `side` runs along y. */
function WallText({ at, wall, size = 11, children }: { at: [number, number, number]; wall: 'front' | 'side'; size?: number; children: ReactNode }) {
  const skew = wall === 'front' ? 26.5 : -26.5
  return (
    <text transform={`translate(${toScreen(...at).join(' ')}) skewY(${skew})`} className="wall-text" fontSize={size}>
      {children}
    </text>
  )
}

export const PlaneWorkshop = memo(function PlaneWorkshop() {
  const w = wallsOf('plane-workshop')
  const { x0, y0, x1, y1 } = w
  return (
    <g>
      <TwoWalls {...w} h={1.5} />
      {/* Lean-to roof, sloping toward the viewer */}
      <path fill="#b9cbd6" d={sketch([[x0 - 0.2, y1 + 0.2, 1.4], [x1 + 0.2, y1 + 0.2, 1.4], [x1 + 0.2, y0 - 0.2, 2.5], [x0 - 0.2, y0 - 0.2, 2.5]], { closed: true, wobble: 2.5 })} />
      <path fill={PAPER} d={sketch([[x1, y1, 1.45], [x1, y0, 1.45], [x1, y0, 2.4]], { closed: true })} />
      {/* Wide door with a half-built plane inside */}
      <path d={sketch([[x0 + 0.5, y1, 0], [x0 + 0.5, y1, 1.1], [x1 - 0.4, y1, 1.1], [x1 - 0.4, y1, 0]])} />
      <path transform={`translate(${toScreen(x0 + 1, y1, 0.35).join(' ')})`} d="M0 0l26 4-10 9-4-7zM26 4 12 6" fill={PAPER} strokeWidth="1.6" />
    </g>
  )
})

export const Hangar = memo(function Hangar({ id, label }: { id: UpgradeId; label: string }) {
  const { x0, y0, x1, y1 } = wallsOf(id)
  const steps = 8
  const arc = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const angle = Math.PI * (1 - i / steps)
    const middle = (x0 + x1) / 2
    return [middle + (Math.cos(angle) * (x1 - x0)) / 2, Math.sin(angle) * 1.5]
  })
  return (
    <g>
      {/* Corrugated roof, one strip at a time from the far side */}
      {arc.slice(1).map(([x, z], i) => {
        const [px, pz] = arc[i]!
        return (
          <path
            key={i}
            fill="#cfd9c9"
            strokeWidth="1.2"
            d={sketch([[px, y1, pz], [x, y1, z], [x, y0, z], [px, y0, pz]], { closed: true, wobble: 0.6, seed: i })}
          />
        )
      })}
      <path fill={PAPER} d={sketch(arc.map(([x, z]) => [x, y1, z]), { closed: true, wobble: 0.6 })} />
      {/* Sliding doors, ajar */}
      <path fill="currentColor" fillOpacity=".75" d={sketch([[x0 + 0.65, y1, 0], [x1 - 0.65, y1, 0], [x1 - 0.65, y1, 0.85], [x0 + 0.65, y1, 0.85]], { closed: true, wobble: 0.8 })} />
      <WallText at={[x0 + 0.62, y1, 1.02]} wall="front" size={10}>
        {label}
      </WallText>
    </g>
  )
})

export const SecondCounter = memo(function SecondCounter() {
  const w = wallsOf('second-counter')
  const { x0, y0, x1, y1 } = w
  return (
    <g>
      <path d={sketch([[x0, y0, 0], [x0, y0, 1.7]])} />
      <TwoWalls {...w} h={0.7} />
      <FlatRoof {...w} h={0.7} fill="#c99a6c" />
      <path d={sketch([[x0, y1, 0.7], [x0, y1, 1.6]])} />
      <path d={sketch([[x1, y1, 0.7], [x1, y1, 1.6]])} />
      <path d={sketch([[x1, y0, 0.7], [x1, y0, 1.7]])} />
      {Array.from({ length: 4 }, (_, i) => {
        const width = (x1 - x0 + 0.3) / 4
        const a = x0 - 0.15 + i * width
        return (
          <path
            key={i}
            fill={i % 2 ? PAPER : '#7fa8b8'}
            d={sketch([[a, y1 + 0.25, 1.5], [a + width, y1 + 0.25, 1.5], [a + width, y0 - 0.1, 1.95], [a, y0 - 0.1, 1.95]], { closed: true, wobble: 0.8, seed: i })}
          />
        )
      })}
    </g>
  )
})

export const PaintShop = memo(function PaintShop() {
  const w = wallsOf('paint-shop')
  const { x0, y1 } = w
  const splats = [['#c8674f', 0.35, 0.5], ['#f2c94c', 0.8, 1], ['#5f8a6b', 1.25, 0.55], ['#4f7393', 1.5, 1.15]] as const
  return (
    <g>
      <TwoWalls {...w} h={1.6} fill="#f7ecd9" />
      <FlatRoof {...w} h={1.6} fill="#e6b5a6" />
      {splats.map(([color, dx, z]) => {
        const [cx, cy] = toScreen(x0 + dx, y1, z)
        return <circle key={color} cx={cx} cy={cy} r="5.5" fill={color} strokeWidth="1.4" />
      })}
      <path d={sketch([[w.x1, y1 - 0.5, 0], [w.x1, y1 - 0.5, 1.1], [w.x1, y1 - 1.1, 1.1], [w.x1, y1 - 1.1, 0]])} />
    </g>
  )
})

export const PetShop = memo(function PetShop() {
  const { x0, y0, x1, y1 } = PET_SHOP_LOT
  const w = { x0: x0 - 0.4, y0: y0 - 0.4, x1: x1 - 0.6, y1: y1 - 0.6 }
  return (
    <g>
      <TwoWalls {...w} h={1.5} />
      <FlatRoof {...w} h={1.5} fill="#e9d8ea" />
      <path d={sketch([[w.x0 + 0.3, w.y1, 0.3], [w.x0 + 1.5, w.y1, 0.3], [w.x0 + 1.5, w.y1, 0.9], [w.x0 + 0.3, w.y1, 0.9]], { closed: true })} />
      {/* Ears in the window */}
      <path transform={`translate(${toScreen(w.x0 + 0.85, w.y1, 0.32).join(' ')})`} d="M-8 0v-9l4 3h6l4-3v15" strokeWidth="1.6" />
      <path d={sketch([[w.x0 + 1.9, w.y1, 0], [w.x0 + 1.9, w.y1, 1], [w.x0 + 2.4, w.y1, 1], [w.x0 + 2.4, w.y1, 0]])} />
      <WallText at={[w.x0 + 0.35, w.y1, 1.06]} wall="front" size={13}>
        PET SHOP
      </WallText>
    </g>
  )
})

/** ZeroPaper Co., then an empty building, then the Factory Floor. */
export const AcrossTheRoad = memo(function AcrossTheRoad({ state }: { state: 'rival' | 'closed' | 'factory' }) {
  const { x0, y0, x1, y1 } = ACROSS
  const w = { x0: x0 - 0.4, y0: y0 - 0.4, x1: x1 - 0.6, y1: y1 - 0.6 }
  const h = 3.4
  const factory = state === 'factory'
  const glass = state === 'rival' ? '#d5e3ea' : PAPER
  return (
    <g>
      <TwoWalls {...w} h={h} fill={factory ? '#eed9c4' : glass} />
      <FlatRoof {...w} h={h} fill={factory ? '#d98e73' : glass} />
      {[0.5, 1.2, 1.9].map((z) => (
        <path key={z} d={sketch([[w.x0 + 0.3, w.y1, z], [w.x1, w.y1, z], [w.x1, w.y0 + 0.3, z]], { wobble: 0.8 })} strokeWidth="1.1" opacity=".5" />
      ))}
      {[0.8, 1.6, 2.4].map((d) => (
        <path key={d} d={sketch([[w.x0 + d, w.y1, 0.2], [w.x0 + d, w.y1, 2.3]], { wobble: 0.8 })} strokeWidth="1.1" opacity=".5" />
      ))}
      <WallText at={[w.x0 + 0.25, w.y1, 2.65]} wall="front" size={factory ? 17 : 15}>
        {state === 'rival' ? 'ZEROPAPER CO.' : state === 'closed' ? 'TO LET' : 'PAPER FACTORY'}
      </WallText>
      {factory &&
        [0.8, 1.8].map((d) => {
          const [x, y] = toScreen(w.x0 + d, w.y0 + 1.5, h)
          return <path key={d} transform={`translate(${x} ${y})`} fill={PAPER} d="M-7 0-5-34H6L8 0zM0-42c-6-6 4-9-1-16" />
        })}
    </g>
  )
})

/** Festival streamers from the shop's roof, shown once the Paint Shop is bought. */
export const Streamers = memo(function Streamers() {
  const colors = ['#e58a76', '#f2c94c', '#8fb996', '#8fb3d1', '#b99be0']
  const [ax, ay] = toScreen(7.9, 2.4, 2.1)
  const [bx, by] = toScreen(16, 1.6, 1.7)
  return (
    <g>
      <path d={`M${ax} ${ay}Q${(ax + bx) / 2} ${(ay + by) / 2 + 40} ${bx} ${by}`} strokeWidth="1.4" />
      {Array.from({ length: 11 }, (_, i) => {
        const t = (i + 0.5) / 11
        const x = ax + (bx - ax) * t
        const y = (1 - t) ** 2 * ay + 2 * t * (1 - t) * ((ay + by) / 2 + 40) + t ** 2 * by
        return <path key={i} transform={`translate(${x} ${y})`} d="M-5-1 5 1 0 11z" fill={colors[i % colors.length]} strokeWidth="1.3" />
      })}
    </g>
  )
})
