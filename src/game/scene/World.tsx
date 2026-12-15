import { Fragment, memo, useMemo, type ReactNode } from 'react'
import { PALETTE } from '../logic/catalog'
import { coverage, itemInfo } from '../logic/items'
import { hasLines } from '../logic/factory'
import { isFlying } from '../logic/planes'
import { signOffers, upgradeInfo } from '../logic/rules'
import { nextGate } from '../logic/story'
import { PART_IDS } from '../logic/catalog'
import { coatColors } from '../logic/staff'
import type { GameSave, Item, Plane, WorldNote } from '../logic/types'
import {
  ACROSS,
  buildings,
  FOLDING_TABLE,
  holds,
  RECYCLING_BIN,
  SALE_SIGNS,
  WORKBENCH,
  HIRING_BOARD,
  type SaleSign,
  NOTE_SPOTS,
  PET_SHOP_LOT,
  PLANE_PADS,
  STALL,
  type Building,
  type BuildingId,
  type Point,
  type Rect,
} from '../logic/world'
import { Ground, StickyNote } from './art'
import {
  AcrossTheRoad,
  FoldingTable,
  HangarInside,
  HangarShell,
  PaintShopInside,
  PaintShopShell,
  PetShop,
  RecyclingBin,
  SaleSignDrawing,
  SecondCounter,
  ShopInside,
  ShopShell,
  Streamers,
  WorkshopInside,
  WorkshopShell,
} from './buildings'
import { sketch, toScreen } from './iso'
import { ItemDrawing } from './items'
import { drawingOrder, type Thing } from './order'
import { PlaneDrawing, PlaneShadow } from './PlaneDrawing'

export interface Person {
  key: string
  at: Point
  draw: ReactNode
}

export interface WorldProps {
  save: GameSave
  /** Notes already in Milo's hands. They stay in the save until he deposits them. */
  hiddenNotes?: Set<string>
  /** Milo first, then the staff. Positions are rounded enough that this re-renders only when the drawing order may change. */
  people?: Person[]
  onNote?: (note: WorldNote) => void
  /** Tapping a closed building sends Milo in. */
  onEnter?: (building: Building) => void
  /** Tapping the folding table. */
  onFold?: () => void
  /** Tapping the recycling bin. */
  onBin?: () => void
  /** Tapping a parked plane. */
  onPlane?: (plane: Plane) => void
  /** Tapping a for-sale sign. */
  onSign?: (sign: SaleSign) => void
  /** Tapping the workbench in the Plane Workshop. */
  onBench?: () => void
  /** Tapping the hiring board on the shop's door wall. */
  onHiring?: () => void
  /** Tapping the Factory Floor, once it's bought. */
  onFactory?: () => void
  /** Design mode: the shop is opened up, and one item can be highlighted. */
  designing?: { selectedId: string | null; problem: boolean }
}

const move = (x: number, y: number, z = 0) => `translate(${toScreen(x, y, z).join(' ')})`

/** Everything in the world, in drawing order: flat things, then standing things from back to front. */
export function World({ save, hiddenNotes, people = [], onNote, onEnter, onFold, onBin, onPlane, onSign, onBench, onHiring, onFactory, designing }: WorldProps) {
  const standing = useMemo(() => buildings(save.upgrades), [save.upgrades])
  const shop = standing[0]!
  const placed = save.items.filter((i) => i.at)
  const indoors = (item: Item) => item.at!.on !== 'floor' || holds(shop.rect, item.at as Point)
  const isFlat = (item: Item) => Boolean(itemInfo(item.kind).flat)
  const draw = (item: Item) => (
    <PlacedItem key={item.id} item={item} shop={shop} highlight={designing?.selectedId === item.id ? (designing.problem ? 'bad' : 'good') : undefined} />
  )
  const stand = (items: Item[]): Thing[] =>
    items
      .filter((i) => i.at!.on === 'floor' && !isFlat(i))
      .map((i) => ({ key: i.id, rect: coverage(i, i.at as Point), draw: draw(i) }))

  const tileOf = ({ at }: Person) => ({ x: Math.round(at.x), y: Math.round(at.y) })
  const roomOf = (person: Person) => standing.find((b) => holds(b.rect, tileOf(person)))
  /** Everyone in this building, or everyone outdoors. */
  const peopleIn = (room: Building | undefined): Thing[] =>
    people
      .filter((p) => roomOf(p) === room)
      .map(({ key, at, draw }) => ({ key, rect: { x0: at.x + 0.3, x1: at.x + 0.7, y0: at.y + 0.3, y1: at.y + 0.7 }, draw }))
  const milo = people[0]

  const opacity = (b: Building) => {
    if (designing) return b.id === 'shop' ? 0 : 0.35
    if (!milo) return 1
    const tile = tileOf(milo)
    const atDoor = tile.x === b.door.outside.x && tile.y === b.door.outside.y
    if (roomOf(milo) === b || atDoor) return 0
    return hides(b, milo.at) ? 0.35 : 1
  }

  const parked = parkedPlanes(save)
  const tapPlane = (spot: ParkedSpot) => (
    <Tappable key={spot.plane.id} label={`${spot.plane.name}: send on a delivery`} onTap={onPlane && (() => onPlane(spot.plane))}>
      <ParkedPlane plane={spot.plane} x={spot.x} y={spot.y} size={spot.size} />
    </Tappable>
  )

  const contents = (b: Building): ReactNode => {
    const inRoom = peopleIn(b)
    if (b.id === 'shop') {
      const inside = placed.filter(indoors)
      return (
        <>
          <ShopInside building={b} look={save.look} />
          {designing && <Grid x0={b.rect.x0} y0={b.rect.y0} x1={b.rect.x1} y1={b.rect.y1} />}
          {inside.filter((i) => i.at!.on !== 'floor').map(draw)}
          {inside.filter((i) => i.at!.on === 'floor' && isFlat(i)).map(draw)}
          <Ordered things={[...stand(inside), ...inRoom, { key: 'folding-table', rect: FOLDING_TABLE, draw: <Table notes={save.stockpile} onFold={onFold} /> }]} />
        </>
      )
    }
    if (b.id === 'plane-workshop') {
      const [cx, cy] = toScreen(WORKBENCH.x, WORKBENCH.y, WORKBENCH.z)
      return (
        <>
          <WorkshopInside building={b} stations={PART_IDS.filter((part) => save.stations[part]).join(' ')} />
          {onBench && (
            <Tappable label="Workbench: upgrade and paint planes" onTap={onBench}>
              <ellipse cx={cx} cy={cy} rx="95" ry="38" fill="transparent" stroke="none" />
            </Tappable>
          )}
          <Ordered things={inRoom} />
        </>
      )
    }
    if (b.id === 'paint-shop') return <><PaintShopInside building={b} /><Ordered things={inRoom} /></>
    return (
      <>
        <HangarInside building={b} />
        {parked.filter((spot) => spot.building === b.id).map(tapPlane)}
        <Ordered things={inRoom} />
      </>
    )
  }

  const shell = (b: Building): ReactNode => {
    if (b.id === 'shop') {
      const hiring = save.upgrades.includes('plane-workshop')
      // The board beside the door, a little larger than drawn so it's easy to tap. Matches ShopShell.
      const board = ([[HIRING_BOARD.x, 6.3, 0.35], [HIRING_BOARD.x, 4.7, 0.35], [HIRING_BOARD.x, 4.7, 1.5], [HIRING_BOARD.x, 6.3, 1.5]] as const).map(([x, y, z]) => toScreen(x, y, z).join(','))
      return (
        <>
          <ShopShell building={b} look={save.look} open={save.upgrades.includes('open-sign')} hiring={hiring} awning={save.upgrades.includes('awning')} />
          {hiring && onHiring && (
            <Tappable label="Hiring board: hire staff, put them on or off duty" onTap={onHiring}>
              <polygon points={board.join(' ')} fill="transparent" stroke="none" />
            </Tappable>
          )}
        </>
      )
    }
    if (b.id === 'plane-workshop') return <WorkshopShell building={b} {...coatColors(save, b.id)} />
    if (b.id === 'paint-shop') return <PaintShopShell building={b} {...coatColors(save, b.id)} />
    return <HangarShell building={b} {...coatColors(save, b.id)} label={b.id === 'hangar' ? '1' : b.id === 'hangar-2' ? '2' : '3'} />
  }

  const things: Thing[] = standing.map((b) => {
    const seen = opacity(b)
    return {
      key: b.id,
      rect: b.rect,
      draw: (
        <>
          <g className={seen === 0 ? 'room' : 'room room-closed'}>{contents(b)}</g>
          <g
            className="shell"
            opacity={seen}
            pointerEvents={seen < 1 || !onEnter ? 'none' : undefined}
            onClick={onEnter && ((event) => {
              event.stopPropagation()
              onEnter(b)
            })}
          >
            {shell(b)}
          </g>
        </>
      ),
    }
  })
  parked.forEach((spot) => {
    if (spot.building === null) things.push({ key: spot.plane.id, rect: spot.rect, draw: tapPlane(spot) })
  })
  const milestone = nextGate(save)
  for (const sign of SALE_SIGNS) {
    const offers = signOffers(save, sign)
    if (offers.length === 0 || designing) continue
    const { x, y } = sign.at
    things.push({
      key: `sign-${sign.id}`,
      rect: { x0: x - 0.4, y0: y - 0.1, x1: x + 0.4, y1: y + 0.1 },
      draw: (
        <Tappable key={sign.id} label={`For sale: ${offers.map((id) => upgradeInfo(id).name).join(', ')}`} onTap={onSign && (() => onSign(sign))}>
          <SaleSignDrawing x={x} y={y} milestone={milestone !== null && offers.includes(milestone)} />
        </Tappable>
      ),
    })
  }
  things.push({ key: 'recycling-bin', rect: RECYCLING_BIN, draw: <Tappable label="Recycling bin: turn notes into coins" onTap={onBin}><RecyclingBin /></Tappable> })
  if (save.upgrades.includes('second-counter')) things.push({ key: 'stall', rect: STALL, draw: <SecondCounter {...coatColors(save, 'second-counter')} /> })
  if (save.story.act > 1) {
    const across = <AcrossTheRoad state={rivalState(save)} lines={save.lines.length} running={save.lines.some((l) => l.on)} />
    const tappable = hasLines(save) && onFactory
    things.push({
      key: 'across',
      rect: ACROSS,
      draw: tappable ? <Tappable label="Factory Floor: factory lines" onTap={onFactory}>{across}</Tappable> : across,
    })
  }
  if (save.upgrades.includes('open-sign')) things.push({ key: 'pet-shop', rect: PET_SHOP_LOT, draw: <PetShop /> })
  const outside = placed.filter((i) => !indoors(i))

  return (
    <>
      <Ground />
      {designing && <Grid x0={0} y0={0} x1={26} y1={14} />}
      {outside.filter(isFlat).map(draw)}
      {save.worldNotes.map((note) => note.spot >= 0 && !hiddenNotes?.has(note.id) && <Note key={note.id} note={note} onNote={onNote} />)}
      <Ordered things={[...things, ...stand(outside), ...peopleIn(undefined)]} />
      {save.upgrades.includes('paint-shop') && <Streamers />}
    </>
  )
}

/** The folding table. Tappable in the live scene; a plain drawing elsewhere. */
const Table = ({ notes, onFold }: { notes: number; onFold?: () => void }) => (
  <Tappable label="Folding table: fold a plane" onTap={onFold}>
    <FoldingTable notes={notes} />
  </Tappable>
)

/** Something in the world that does a thing when tapped, or by keyboard. A plain drawing when `onTap` is missing. */
export function Tappable({ label, onTap, children }: { label: string; onTap?: () => void; children: ReactNode }) {
  if (!onTap) return children
  return (
    <g
      className="world-note"
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation()
        onTap()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onTap()
      }}
    >
      <title>{label}</title>
      {children}
    </g>
  )
}

export interface ParkedSpot {
  plane: Plane
  /** Where it's drawn, in tiles. */
  x: number
  y: number
  size: number
  /** The hangar it's in, or null on a pad outside. */
  building: BuildingId | null
  rect: Rect
}

/** Every plane at home and where it stands: the first two on the pads outside, the rest four to a hangar. */
export function parkedPlanes(save: GameSave): ParkedSpot[] {
  const hangars = buildings(save.upgrades).filter((b) => b.id.startsWith('hangar'))
  return save.planes.flatMap((plane, n): ParkedSpot[] => {
    if (isFlying(save, plane)) return []
    const pad = PLANE_PADS[n]
    if (pad) return [{ plane, x: pad.x0 + 0.5, y: pad.y0 + 0.1, size: 0.85, building: null, rect: pad }]
    const i = (n - PLANE_PADS.length) % 4
    const b = hangars[Math.floor((n - PLANE_PADS.length) / 4)]
    if (!b) return []
    return [{ plane, x: b.rect.x0 + 0.5 + (i % 2) * 2, y: b.rect.y0 + 0.3 + Math.floor(i / 2) * 1.5, size: 0.72, building: b.id, rect: b.rect }]
  })
}

const Ordered = ({ things }: { things: Thing[] }) => drawingOrder(things).map((t) => <Fragment key={t.key}>{t.draw}</Fragment>)

function rivalState({ story }: GameSave) {
  if (story.act === 5) return 'factory'
  return story.seen.includes('rival-closes') || story.showing === 'rival-closes' ? 'closed' : 'rival'
}

/** Whether a building stands between Milo and the viewer. */
function hides({ rect }: Building, at: Point): boolean {
  const across = at.x - at.y
  const behind = Math.max(rect.x0 - at.x, rect.y0 - at.y)
  return behind > 0 && behind <= 3 && across > rect.x0 - rect.y1 && across < rect.x1 - rect.y0
}

function ParkedPlane({ plane, x, y, size }: { plane: Plane; x: number; y: number; size: number }) {
  return (
    <g transform={`${move(x, y)} scale(${size})`}>
      <PlaneShadow />
      <PlaneDrawing plane={plane} />
    </g>
  )
}

function Note({ note, onNote }: { note: WorldNote; onNote?: (note: WorldNote) => void }) {
  const spot = NOTE_SPOTS[note.spot]!
  return (
    <g
      transform={move(spot.x, spot.y)}
      className={onNote && 'world-note'}
      onClick={onNote && ((event) => {
        event.stopPropagation()
        onNote(note)
      })}
    >
      <title>{note.title}</title>
      {/* Invisible, finger-sized tap area */}
      {onNote && <circle r="26" fill="transparent" stroke="none" />}
      <g className="note-drop">
        <StickyNote color={note.color} />
      </g>
    </g>
  )
}

const HIGHLIGHT = { good: PALETTE[12][1], bad: PALETTE[4][1] }

/** `data-item` is how design mode finds what was tapped. In play, items let taps through to the ground. */
const PlacedItem = memo(function PlacedItem({ item, shop, highlight }: { item: Item; shop: Building; highlight?: 'good' | 'bad' }) {
  const drawing = <ItemDrawing kind={item.kind} color={item.color} turned={item.turned} />
  const { w } = itemInfo(item.kind)
  const at = item.at!

  if (at.on !== 'floor') {
    // Walls are drawn left to right, which on the left wall runs toward the back.
    const start = at.on === 'left' ? toScreen(shop.rect.x0 - 0.5, at.n + w - 0.5) : toScreen(at.n - 0.5, shop.rect.y0 - 0.5)
    return (
      <g data-item={item.id} className="item" transform={`matrix(1 ${at.on === 'left' ? -0.5 : 0.5} 0 1 ${start.join(' ')})`}>
        <rect x="0" y="-68" width={w * 34} height="46" fill={highlight ? HIGHLIGHT[highlight] : 'transparent'} fillOpacity=".7" stroke="none" />
        {drawing}
      </g>
    )
  }
  const r = coverage(item, { x: 0, y: 0 })
  const tiles = sketch([[-0.5, -0.5], [r.x1 - 0.5, -0.5], [r.x1 - 0.5, r.y1 - 0.5], [-0.5, r.y1 - 0.5]], { closed: true, wobble: 0.8 })
  return (
    <g data-item={item.id} className="item" transform={move(at.x, at.y)}>
      <path d={tiles} fill={highlight ? HIGHLIGHT[highlight] : 'transparent'} fillOpacity=".8" stroke="none" />
      {drawing}
    </g>
  )
})

function Grid(r: { x0: number; y0: number; x1: number; y1: number }) {
  const lines: string[] = []
  const line = (a: [number, number], b: [number, number]) => lines.push(`M${toScreen(...a).join(' ')}L${toScreen(...b).join(' ')}`)
  for (let x = r.x0; x <= r.x1; x++) line([x - 0.5, r.y0 - 0.5], [x - 0.5, r.y1 - 0.5])
  for (let y = r.y0; y <= r.y1; y++) line([r.x0 - 0.5, y - 0.5], [r.x1 - 0.5, y - 0.5])
  return <path d={lines.join('')} strokeWidth="1" opacity=".16" />
}

