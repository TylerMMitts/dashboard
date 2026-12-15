import { memo, type CSSProperties, type ReactNode } from 'react'
import { PART_IDS, type PartId } from '../logic/catalog'
import type { Colors } from '../logic/staff'
import type { ShopLook } from '../logic/types'
import { ACROSS, FOLDING_TABLE, PET_SHOP_LOT, RECYCLING_BIN, STALL, type Building, type Rect } from '../logic/world'
import { sketch, toScreen } from './iso'
import { ShopPatterns } from './patterns'
import { At, Box, Drum, Face, Line, WallText } from './shapes'

/**
 * Buildings Milo can enter come in two parts:
 *   Inside: the floor and the two far walls. Always drawn, underneath.
 *   Shell:  the two near walls and the roof. Fades away when he's inside.
 * Whatever stands in the room is drawn between them. Walls run along tile edges, half a tile out from
 * tile centers.
 */

const PAPER = '#faf8f2'

/** Wall lines of a rectangle of tiles: left and right on x, back and front on y. */
const edges = ({ x0, y0, x1, y1 }: Rect) => ({ L: x0 - 0.5, R: x1 - 0.5, B: y0 - 0.5, F: y1 - 0.5 })

/** Height of the far walls indoors. */
export const ROOM_HEIGHT = 2.1

// ---------- Inside ----------

/** The floor outline also marks where the near walls were, with a gap at the door. */
function Room({ rect, door, wall = PAPER, floor = PAPER, patterned = false }: { rect: Rect; door: Building['door']; wall?: string; floor?: string; patterned?: boolean }) {
  const { L, R, B, F } = edges(rect)
  const h = ROOM_HEIGHT
  const ground = sketch([[L, B], [R, B], [R, F], [L, F]], { closed: true })
  const left = sketch([[L, B, 0], [L, F, 0], [L, F, h], [L, B, h]], { closed: true, seed: 3 })
  const right = sketch([[L, B, 0], [R, B, 0], [R, B, h], [L, B, h]], { closed: true, seed: 4 })
  const { x, y } = door.inside
  const gap: [number, number][] = door.outside.x > x ? [[R, y - 0.45], [R, y + 0.45]] : [[x - 0.45, F], [x + 0.45, F]]
  return (
    <g>
      <path d={ground} fill={floor} />
      {patterned && <path d={ground} fill="url(#shop-floor)" stroke="none" />}
      <path d={left} fill={wall} />
      <path d={left} fill={patterned ? 'url(#wallpaper-left)' : 'none'} stroke="none" />
      <path d={left} fill="#2b2926" fillOpacity=".07" stroke="none" />
      <path d={right} fill={wall} />
      <path d={right} fill={patterned ? 'url(#wallpaper-right)' : 'none'} stroke="none" />
      <path d={sketch(gap)} stroke={floor === PAPER ? PAPER : floor} strokeWidth="6" />
    </g>
  )
}

export const ShopInside = memo(function ShopInside({ building, look }: { building: Building; look: ShopLook }) {
  return (
    <>
      <ShopPatterns wallpaper={look.wallpaper.style} floor={look.floor.style} />
      <Room rect={building.rect} door={building.door} wall={look.wallpaper.color} floor={look.floor.color} patterned />
    </>
  )
})

/** The table in the shop where planes are folded, with a sheet of paper and a few sticky notes waiting. */
export const FoldingTable = memo(function FoldingTable({ notes }: { notes: number }) {
  const x = FOLDING_TABLE.x0
  const y = FOLDING_TABLE.y0
  const colors = ['#f6e08a', '#f3b6c0', '#a9d8c8'].slice(0, Math.min(3, notes))
  return (
    <g>
      <Box x={[x - 0.38, x + 0.38]} y={[y - 0.38, y + 0.38]} z={[0, 0.6]} fill="#c99a6c" />
      <Box x={[x - 0.25, x + 0.1]} y={[y - 0.25, y + 0.12]} z={[0.6, 0.64]} fill={PAPER} width={1.2} />
      {colors.map((color, i) => (
        <Box key={color} x={[x + 0.12, x + 0.3]} y={[y - 0.05 + i * 0.03, y + 0.13 + i * 0.03]} z={[0.6 + i * 0.03, 0.63 + i * 0.03]} fill={color} width={1} />
      ))}
    </g>
  )
})

/** The green recycling bin by the shop, with the three-arrow loop on its front. */
export const RecyclingBin = memo(function RecyclingBin() {
  const x = RECYCLING_BIN.x0
  const y = RECYCLING_BIN.y0
  const [cx, cy] = toScreen(x, y + 0.32, 0.42)
  return (
    <g>
      <Box x={[x - 0.3, x + 0.3]} y={[y - 0.32, y + 0.32]} z={[0, 0.78]} fill="#7fa77a" />
      <Box x={[x - 0.34, x + 0.34]} y={[y - 0.36, y + 0.36]} z={[0.78, 0.86]} fill="#5f8a5b" />
      <g transform={`translate(${cx} ${cy})`} strokeWidth="1.6" stroke="#fffefa">
        <path d="M-5 3 L0 -5 L5 3 Z" fill="none" />
        <path d="M-1 -6 L1 -4 M3 4 L6 3 M-6 3 L-4 5" />
      </g>
    </g>
  )
})

/** A for-sale sign on a post. The next story milestone's sign is sticky-note yellow. */
export const SaleSignDrawing = memo(function SaleSignDrawing({ x, y, milestone }: { x: number; y: number; milestone: boolean }) {
  return (
    <g>
      <Line points={[[x, y, 0], [x, y, 0.8]]} width={3} />
      <Face fill={milestone ? '#f6e08a' : PAPER} width={2} points={[[x - 0.55, y, 0.7], [x + 0.55, y, 0.7], [x + 0.55, y, 1.36], [x - 0.55, y, 1.36]]} />
      <WallText at={[x, y, 1.1]} wall="front" size={10} centered>FOR</WallText>
      <WallText at={[x, y, 0.83]} wall="front" size={10} centered>SALE</WallText>
      {/* A bigger, invisible target for fingers. */}
      <circle cx={toScreen(x, y)[0]} cy={toScreen(x, y, 0.9)[1]} r="30" fill="transparent" stroke="none" />
    </g>
  )
})

/** A color for each upgrade track, used for its part station. */
export const PART_COLORS: Record<PartId, string> = {
  capacity: '#e9a15f',
  lift: '#c99a6c',
  range: '#4f7393',
  speed: '#c65b78',
  fuel: '#f2d05c',
  landing: '#5b9a9a',
}

/** `stations` lists the part stations bought, joined with spaces so memo can compare it. */
export const WorkshopInside = memo(function WorkshopInside({ building, stations }: { building: Building; stations: string }) {
  const { x0, y0, x1 } = building.rect
  return (
    <g>
      <Room rect={building.rect} door={building.door} floor="#efe4d2" />
      {/* Pegboard with tools, above the bench */}
      <Face fill="#e3d3b8" width={1.6} points={[[x0, y0 - 0.5, 1.15], [x1 - 1.2, y0 - 0.5, 1.15], [x1 - 1.2, y0 - 0.5, 1.9], [x0, y0 - 0.5, 1.9]]} />
      {[0.5, 1.1, 1.7].map((d) => <Line key={d} width={3} points={[[x0 + d, y0 - 0.5, 1.35], [x0 + d, y0 - 0.5, 1.7]]} />)}
      <Box x={[x0 - 0.3, x1 - 0.8]} y={[y0 - 0.35, y0 + 0.35]} z={[0, 0.62]} fill="#c99a6c" />
      {!stations && <Box x={[x0 + 1.9, x0 + 2.5]} y={[y0 - 0.2, y0 + 0.2]} z={[0.62, 0.78]} fill={PAPER} width={1.3} />}
      {/* Part stations: a little press on the bench for each track */}
      {PART_IDS.map((part, i) =>
        stations.split(' ').includes(part) ? (
          <g key={part}>
            <Box x={[x0 - 0.2 + i * 0.56, x0 + 0.22 + i * 0.56]} y={[y0 - 0.22, y0 + 0.2]} z={[0.62, 0.92]} fill={PART_COLORS[part]} width={1.4} />
            <Box x={[x0 - 0.1 + i * 0.56, x0 + 0.12 + i * 0.56]} y={[y0 - 0.12, y0 + 0.1]} z={[0.92, 1.1]} fill={PAPER} width={1.2} />
          </g>
        ) : null,
      )}
    </g>
  )
})

export const HangarInside = memo(function HangarInside({ building }: { building: Building }) {
  const { L, R, B, F } = edges(building.rect)
  return (
    <g>
      <path d={sketch([[L, B], [R, B], [R, F], [L, F]], { closed: true })} fill="#eceae2" />
      <path d={sketch(arch(L, R).map(([x, z]) => [x, B, z]), { closed: true, wobble: 0.6 })} fill="#dfe5da" />
      <Line width={1.4} opacity={0.4} points={[[(L + R) / 2, B], [(L + R) / 2, F]]} />
    </g>
  )
})

export const PaintShopInside = memo(function PaintShopInside({ building }: { building: Building }) {
  const { x0, y0 } = building.rect
  const cans = ['#c8674f', '#f2d05c', '#5f8a6b', '#4f7393', '#8a6a9c']
  return (
    <g>
      <Room rect={building.rect} door={building.door} wall="#fbf1e0" floor="#f2ead9" />
      <Box x={[x0 - 0.3, x0 + 2.3]} y={[y0 - 0.35, y0 + 0.2]} z={[0, 0.5]} fill="#c99a6c" />
      {cans.map((c, i) => <Drum key={c} x={x0 - 0.05 + i * 0.5} y={y0 - 0.08} z={[0.5, 0.82]} r={0.16} fill={c} />)}
    </g>
  )
})

// ---------- Shells ----------

const Walls = ({ rect, h, fill = PAPER }: { rect: Rect; h: number; fill?: string }) => {
  const { L, R, B, F } = edges(rect)
  return (
    <>
      <Face fill={fill} width={2.2} points={[[L, F, 0], [R, F, 0], [R, F, h], [L, F, h]]} />
      <Face fill={fill} width={2.2} shade={fill === PAPER ? 0 : 0.08} points={[[R, F, 0], [R, B, 0], [R, B, h], [R, F, h]]} />
    </>
  )
}

const FlatRoof = ({ rect, h, fill = PAPER }: { rect: Rect; h: number; fill?: string }) => {
  const { L, R, B, F } = edges(rect)
  return <Face fill={fill} width={2.2} points={[[L, F, h], [R, F, h], [R, B, h], [L, B, h]]} />
}

export const ShopShell = memo(function ShopShell({ building, look, open, hiring, awning }: { building: Building; look: ShopLook; open: boolean; hiring: boolean; awning: boolean }) {
  const { L, R, B, F } = edges(building.rect)
  const wall = ROOM_HEIGHT
  const eave = 0.45
  const middle = (B + F) / 2
  const ridge = wall + 0.5 + (F - B) * 0.3
  const doorY = building.door.inside.y
  const windows = R - L > 6 ? [L + 0.7, L + 4] : [L + 1]
  return (
    <g>
      <g className="shop-cutaway">
        <Walls rect={building.rect} h={wall} fill={look.walls} />
        {windows.map((x) => (
          <g key={x}>
            <Face fill={PAPER} width={2} points={[[x, F, 0.6], [x + 2.4, F, 0.6], [x + 2.4, F, 1.45], [x, F, 1.45]]} />
            <Line width={1.4} points={[[x + 1.2, F, 0.6], [x + 1.2, F, 1.45]]} />
            <Line width={1.2} opacity={0.6} points={[[x + 0.3, F, 1.1], [x + 0.6, F, 1.35]]} />
          </g>
        ))}
        <Face fill={look.door} width={2} points={[[R, doorY + 0.5, 0], [R, doorY + 0.5, 1.35], [R, doorY - 0.5, 1.35], [R, doorY - 0.5, 0]]} />
        <At x={R} y={doorY - 0.32} z={0.6}><circle r="1.8" fill="currentColor" /></At>
        {open && (
          <>
            <Face fill="#d9634c" width={1.8} points={[[R, doorY + 0.34, 0.82], [R, doorY - 0.34, 0.82], [R, doorY - 0.34, 1.16], [R, doorY + 0.34, 1.16]]} />
            <text transform={`translate(${toScreen(R, doorY + 0.27, 0.91).join(' ')}) skewY(-26.5)`} className="open-sign">OPEN</text>
          </>
        )}
        {/* Hiring board beside the door */}
        {hiring && (
          <>
            <Face fill="#c99a6c" width={1.8} points={[[R, 6.1, 0.5], [R, 4.9, 0.5], [R, 4.9, 1.35], [R, 6.1, 1.35]]} />
            {(['#f6e08a', '#f3b6c0', '#a9d8c8'] as const).map((color, i) => (
              <Face key={color} fill={color} width={1.1} points={[[R, 6 - i * 0.36, 0.6], [R, 5.74 - i * 0.36, 0.6], [R, 5.74 - i * 0.36, 0.92], [R, 6 - i * 0.36, 0.92]]} />
            ))}
            <WallText at={[R, 5.5, 1.04]} wall="side" size={8.5} centered>HIRING</WallText>
          </>
        )}
        {awning &&
          Array.from({ length: Math.round((R - L - 1) * 2) }, (_, i) => {
            const a = L + 0.5 + i * 0.5
            return <Face key={i} fill={i % 2 ? PAPER : look.awning} width={1.8} points={[[a, F, 1.85], [a + 0.5, F, 1.85], [a + 0.5, F + 0.65, 1.5], [a, F + 0.65, 1.5]]} />
          })}
      </g>
      <g className="shop-roof">
        <Face fill={look.roof} width={2.2} points={[[L - eave, F + eave, wall], [R + eave, F + eave, wall], [R - 1.2, middle, ridge], [L + 1.2, middle, ridge]]} />
        <Face fill={look.roof} width={2.2} shade={look.roof === PAPER ? 0 : 0.12} points={[[R + eave, F + eave, wall], [R + eave, B - eave, wall], [R - 1.2, middle, ridge]]} />
        {[0.15, 0.32, 0.5, 0.68, 0.85].map((t) => (
          <Line key={t} width={1.2} opacity={0.45} points={[[L - eave + t * (R - L + 2 * eave), F + eave, wall], [L + 1.2 + t * (R - L - 2.4), middle, ridge]]} />
        ))}
        {/* The name stands on the eaves, over the door */}
        {look.name && (
          <>
            <Face fill={look.door} width={2} points={[[R + eave, 9, wall + 0.05], [R + eave, 5, wall + 0.05], [R + eave, 5, wall + 0.72], [R + eave, 9, wall + 0.72]]} />
            <Face fill={PAPER} width={1.3} points={[[R + eave, 8.88, wall + 0.13], [R + eave, 5.12, wall + 0.13], [R + eave, 5.12, wall + 0.64], [R + eave, 8.88, wall + 0.64]]} />
            <WallText at={[R + eave, 7, wall + 0.25]} wall="side" size={15} centered>{look.name}</WallText>
          </>
        )}
      </g>
    </g>
  )
})

export const WorkshopShell = memo(function WorkshopShell({ building, walls, roof }: { building: Building } & Colors) {
  const { L, R, B, F } = edges(building.rect)
  const doorX = building.door.inside.x
  return (
    <g>
      <Walls rect={building.rect} h={1.5} fill={walls} />
      <Face fill={walls} width={2} shade={walls === PAPER ? 0 : 0.08} points={[[R, F, 1.45], [R, B, 1.45], [R, B, 2.4]]} />
      <Face fill={roof} width={2.2} points={[[L - 0.2, F + 0.25, 1.4], [R + 0.2, F + 0.25, 1.4], [R + 0.2, B - 0.2, 2.5], [L - 0.2, B - 0.2, 2.5]]} />
      <Face fill="#e3d3b8" width={2} points={[[doorX - 0.5, F, 0], [doorX + 0.5, F, 0], [doorX + 0.5, F, 1.15], [doorX - 0.5, F, 1.15]]} />
      <WallText at={[doorX + 0.75, F, 0.6]} wall="front" size={12}>PLANES</WallText>
    </g>
  )
})

/** Points along a half circle over a wall, as [x, z]. */
function arch(L: number, R: number): [number, number][] {
  const steps = 10
  return Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const angle = Math.PI * (1 - i / steps)
    return [(L + R) / 2 + (Math.cos(angle) * (R - L)) / 2, Math.sin(angle) * 2]
  })
}

export const HangarShell = memo(function HangarShell({ building, label, walls, roof }: { building: Building; label: string } & Colors) {
  const { L, R, B, F } = edges(building.rect)
  const points = arch(L, R)
  const doorX = building.door.inside.x
  return (
    <g>
      {/* Corrugated roof, one strip at a time from the far side */}
      {points.slice(1).map(([x, z], i) => {
        const [px, pz] = points[i]!
        return <Face key={i} fill={roof} width={1.2} points={[[px, F, pz], [x, F, z], [x, B, z], [px, B, pz]]} />
      })}
      <path fill={walls} d={sketch(points.map(([x, z]) => [x, F, z]), { closed: true, wobble: 0.6 })} />
      <Face fill="#55504a" width={2} points={[[doorX - 0.7, F, 0], [doorX + 0.7, F, 0], [doorX + 0.7, F, 1.2], [doorX - 0.7, F, 1.2]]} />
      <WallText at={[doorX - 0.14, F, 1.38]} wall="front" size={14}>{label}</WallText>
    </g>
  )
})

export const PaintShopShell = memo(function PaintShopShell({ building, walls, roof }: { building: Building } & Colors) {
  const { L, F } = edges(building.rect)
  const doorX = building.door.inside.x
  const splats = [['#c8674f', 0.35, 0.5], ['#f2c94c', 0.6, 1.15], ['#5f8a6b', 2.2, 0.6], ['#4f7393', 2.6, 1.15]] as const
  return (
    <g>
      <Walls rect={building.rect} h={1.6} fill={walls} />
      <FlatRoof rect={building.rect} h={1.6} fill={roof} />
      {splats.map(([color, dx, z]) => <At key={color} x={L + dx} y={F} z={z}><circle r="6" fill={color} strokeWidth="1.4" /></At>)}
      <Face fill="#c99a6c" width={2} points={[[doorX - 0.45, F, 0], [doorX + 0.45, F, 0], [doorX + 0.45, F, 1.2], [doorX - 0.45, F, 1.2]]} />
    </g>
  )
})

// ---------- Solid buildings ----------

export const SecondCounter = memo(function SecondCounter({ walls, roof }: Colors) {
  const { L, R, B, F } = edges(STALL)
  const [x0, x1, y0, y1] = [L + 0.1, R - 0.1, B + 0.1, F - 0.1]
  const stripe = (x1 - x0 + 0.3) / 6
  return (
    <g>
      <Line points={[[x0, y0, 0], [x0, y0, 1.7]]} />
      <Box x={[x0, x1]} y={[y0, y1]} z={[0, 0.7]} fill={walls} />
      <Line points={[[x0, y1, 0.7], [x0, y1, 1.6]]} />
      <Line points={[[x1, y1, 0.7], [x1, y1, 1.6]]} />
      <Line points={[[x1, y0, 0.7], [x1, y0, 1.7]]} />
      {Array.from({ length: 6 }, (_, i) => {
        const a = x0 - 0.15 + i * stripe
        return <Face key={i} fill={i % 2 ? PAPER : roof} width={1.8} points={[[a, y1 + 0.25, 1.5], [a + stripe, y1 + 0.25, 1.5], [a + stripe, y0 - 0.1, 1.95], [a, y0 - 0.1, 1.95]]} />
      })}
    </g>
  )
})

export const PetShop = memo(function PetShop() {
  const { L, F } = edges(PET_SHOP_LOT)
  return (
    <g>
      <Walls rect={PET_SHOP_LOT} h={1.5} />
      <FlatRoof rect={PET_SHOP_LOT} h={1.5} fill="#e9d8ea" />
      <Face fill={PAPER} width={2} points={[[L + 0.3, F, 0.3], [L + 1.5, F, 0.3], [L + 1.5, F, 0.9], [L + 0.3, F, 0.9]]} />
      {/* Ears in the window */}
      <At x={L + 0.85} y={F} z={0.32}><path d="M-8 0v-9l4 3h6l4-3v15" strokeWidth="1.6" /></At>
      <Face fill="#cdb9e0" width={2} points={[[L + 1.9, F, 0], [L + 2.5, F, 0], [L + 2.5, F, 1], [L + 1.9, F, 1]]} />
      <WallText at={[L + 0.35, F, 1.06]} wall="front" size={13}>PET SHOP</WallText>
    </g>
  )
})

/** ZeroPaper Co., then an empty building, then the Factory Floor. */
export const AcrossTheRoad = memo(function AcrossTheRoad({
  state,
  lines = 0,
  running = false,
}: {
  state: 'rival' | 'closed' | 'factory'
  lines?: number
  running?: boolean
}) {
  const { L, R, B, F } = edges(ACROSS)
  const h = 3.4
  const factory = state === 'factory'
  const glass = state === 'rival' ? '#d5e3ea' : PAPER
  return (
    <g>
      <Walls rect={ACROSS} h={h} fill={factory ? '#eed9c4' : glass} />
      <FlatRoof rect={ACROSS} h={h} fill={factory ? '#d98e73' : glass} />
      {[0.5, 1.2, 1.9].map((z) => <Line key={z} width={1.1} opacity={0.5} points={[[L + 0.3, F, z], [R, F, z], [R, B + 0.3, z]]} />)}
      {[0.9, 1.8, 2.7].map((d) => <Line key={d} width={1.1} opacity={0.5} points={[[L + d, F, 0.2], [L + d, F, 2.3]]} />)}
      <WallText at={[L + 0.35, F, 2.65]} wall="front" size={factory ? 18 : 16}>
        {state === 'rival' ? 'ZEROPAPER CO.' : state === 'closed' ? 'TO LET' : 'PAPER FACTORY'}
      </WallText>
      {factory && [1, 2.2].map((d) => (
        <At key={d} x={L + d} y={B + 1.8} z={h}>
          <path fill={PAPER} d={running ? 'M-7 0-5-34H6L8 0z' : 'M-7 0-5-34H6L8 0zM0-42c-6-6 4-9-1-16'} />
          {running && [0, 1, 2].map((i) => <circle key={i} className="factory-smoke" style={{ animationDelay: `${i * 0.9}s` }} cx="0" cy="-40" r="6" fill={PAPER} strokeWidth="1.4" />)}
        </At>
      ))}
      {/* A conveyor out of the front for each line, carrying planes along while it runs */}
      {factory && Array.from({ length: lines }, (_, i) => <Conveyor key={i} y={F + 0.25 + i * 0.7} from={L + 0.3} to={R - 0.2} running={running} />)}
    </g>
  )
})

function Conveyor({ y, from, to, running }: { y: number; from: number; to: number; running: boolean }) {
  const [ax, ay] = toScreen(from, y, 0.32)
  const [bx, by] = toScreen(to, y, 0.32)
  return (
    <g>
      <Box x={[from, to]} y={[y - 0.2, y + 0.2]} z={[0, 0.3]} fill="#8f8a80" width={1.5} />
      {[0.25, 0.5, 0.75].map((t) => <Line key={t} width={1} opacity={0.5} points={[[from + (to - from) * t, y - 0.2, 0.3], [from + (to - from) * t, y + 0.2, 0.3]]} />)}
      {running && [0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${ax} ${ay})`}>
          <path className="conveyor-plane" style={{ '--dx': `${bx - ax}px`, '--dy': `${by - ay}px`, animationDelay: `${i * -1.6}s` } as CSSProperties} d="M-9 0 9-4-2 4z" fill={PAPER} strokeWidth="1.4" />
        </g>
      ))}
    </g>
  )
}

/** Festival streamers from the shop's roof to the Paint Shop, for act 4 onward. */
export const Streamers = memo(function Streamers() {
  const colors = ['#e58a76', '#f2c94c', '#8fb996', '#8fb3d1', '#b99be0']
  const [ax, ay] = toScreen(10, 4.6, 2.1)
  const [bx, by] = toScreen(22.6, 5.6, 1.7)
  const sag = (ay + by) / 2 + 46
  const flags: ReactNode[] = Array.from({ length: 16 }, (_, i) => {
    const t = (i + 0.5) / 16
    const x = ax + (bx - ax) * t
    const y = (1 - t) ** 2 * ay + 2 * t * (1 - t) * sag + t ** 2 * by
    return <path key={i} transform={`translate(${x} ${y})`} d="M-5-1 5 1 0 11z" fill={colors[i % colors.length]} strokeWidth="1.3" />
  })
  return (
    <g pointerEvents="none">
      <path d={`M${ax} ${ay}Q${(ax + bx) / 2} ${sag} ${bx} ${by}`} strokeWidth="1.4" />
      {flags}
    </g>
  )
})
