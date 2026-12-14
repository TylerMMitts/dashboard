import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { PAINTS, type UpgradeId } from '../logic/catalog'
import type { Milo } from '../logic/milo'
import type { GameSave, WorldNote } from '../logic/types'
import { FOOTPRINTS, inFrontOfShop, isBlocked, MILO_START, NOTE_SPOTS, PET_SPOTS, type Point } from '../logic/world'
import { Bench, DepartingPlane, FlowerPot, Ground, MiloFigure, Shop, StickyNote, StreetLamp } from './art'
import { AcrossTheRoad, Hangar, PaintShop, PetShop, PlaneWorkshop, SecondCounter, Streamers } from './buildings'
import { toScreen, toTile } from './iso'
import { PetDrawing } from './pets'

/**
 * Painter's order: things farther from the viewer are drawn first. x + y sorts single tiles, but the
 * shop is many tiles wide, so everything is first split into "behind the shop" and "in front of it".
 */
const SHOP_DEPTH = 500
const depthOf = (p: Point) => p.x + p.y + (inFrontOfShop(p) ? 1000 : 0)

/** Beyond the side street: in front of everything Milo can reach. */
const ACROSS_DEPTH = 2000

const UPGRADE_ART: Partial<Record<UpgradeId, ReactNode>> = {
  'flower-pot': <FlowerPot />,
  bench: <Bench />,
  'street-lamp': <StreetLamp />,
  'plane-workshop': <PlaneWorkshop />,
  'second-counter': <SecondCounter />,
  'paint-shop': <PaintShop />,
  hangar: <Hangar id="hangar" label="1" />,
  'hangar-2': <Hangar id="hangar-2" label="2" />,
  'hangar-3': <Hangar id="hangar-3" label="3" />,
}

function acrossTheRoad({ story }: GameSave): ReactNode {
  if (story.act === 1) return null
  const closed = story.seen.includes('rival-closes') || story.showing === 'rival-closes'
  return <AcrossTheRoad state={story.act === 5 ? 'factory' : closed ? 'closed' : 'rival'} />
}

interface Thing {
  key: string
  depth: number
  draw: ReactNode
}

function buildThings(
  save: GameSave,
  hidden: Set<string>,
  { seeThroughShop = false, onNote }: { seeThroughShop?: boolean; onNote?: (note: WorldNote) => void } = {},
): Thing[] {
  const things: Thing[] = [
    {
      key: 'shop',
      depth: SHOP_DEPTH,
      draw: (
        <g className="shop-fade" opacity={seeThroughShop ? 0.4 : 1}>
          <Shop
            upgrades={save.upgrades}
            walls={save.paint ? PAINTS.walls[save.paint.walls] : undefined}
            roof={save.paint ? PAINTS.roof[save.paint.roof] : undefined}
          />
        </g>
      ),
    },
  ]
  for (const id of save.upgrades) {
    const f = FOOTPRINTS[id]
    if (!f) continue
    const middle = { x: f.x + (f.w - 1) / 2, y: f.y + (f.d - 1) / 2 }
    things.push({ key: id, depth: depthOf(middle), draw: UPGRADE_ART[id] })
  }
  for (const id of save.petItems) {
    const spot = PET_SPOTS[id]
    things.push({
      key: id,
      // The cat goes on top of its cushion.
      depth: depthOf(spot) - (id === 'cushion' ? 0.25 : 0),
      draw: (
        <g transform={`translate(${toScreen(spot.x, spot.y).join(' ')})`}>
          <PetDrawing id={id} />
        </g>
      ),
    })
  }
  things.push({ key: 'across', depth: ACROSS_DEPTH, draw: acrossTheRoad(save) })
  if (save.upgrades.includes('open-sign')) things.push({ key: 'pet-shop', depth: ACROSS_DEPTH + 1, draw: <PetShop /> })
  if (save.paint) things.push({ key: 'streamers', depth: ACROSS_DEPTH + 2, draw: <Streamers /> })
  for (const note of save.worldNotes) {
    if (note.spot < 0 || hidden.has(note.id)) continue
    const spot = NOTE_SPOTS[note.spot]!
    things.push({
      key: note.id,
      // Notes lie flat, so anything standing on the same tile is drawn over them.
      depth: depthOf(spot) - 0.5,
      draw: (
        <g
          transform={`translate(${toScreen(spot.x, spot.y).join(' ')})`}
          className={onNote && 'world-note'}
          onClick={
            onNote &&
            ((event) => {
              event.stopPropagation()
              onNote(note)
            })
          }
        >
          <title>{note.title}</title>
          {/* Invisible, finger-sized tap area */}
          {onNote && <circle r="26" fill="transparent" stroke="none" />}
          <g className="note-drop">
            <StickyNote color={note.color} />
          </g>
        </g>
      ),
    })
  }
  return things.sort((a, b) => a.depth - b.depth)
}

/** The street and shop, without interaction: Milo waits by the door. For the Dashboard. */
export function StillScene({ save }: { save: GameSave }) {
  const things = buildThings(save, new Set())
  const depth = depthOf(MILO_START)
  return (
    <svg
      viewBox="-250 -20 620 400"
      className="scene w-full"
      role="img"
      aria-label={`Milo outside his shop. ${save.worldNotes.length} sticky notes on the grass.`}
    >
      <Ground />
      {things.filter((t) => t.depth <= depth).map((t) => <Fragment key={t.key}>{t.draw}</Fragment>)}
      <g transform={`translate(${toScreen(MILO_START.x, MILO_START.y).join(' ')})`} className="milo-idle">
        <MiloFigure carrying={[]} />
      </g>
      {things.filter((t) => t.depth > depth).map((t) => <Fragment key={t.key}>{t.draw}</Fragment>)}
    </svg>
  )
}

const VIEW = { width: 720, height: 440 }
/** Seconds for the camera to close about two thirds of its distance to Milo. */
const CAMERA_LAG = 0.45

/**
 * The live world. React draws things that change rarely. Milo and the camera move every frame, so the
 * animation loop writes their transforms straight to the DOM instead of re-rendering.
 */
export function Scene({
  save,
  milo,
  taken,
  onNote,
}: {
  save: GameSave
  milo: Milo
  /** Notes already in Milo's hands. They stay in the save until he deposits them. */
  taken: Set<string>
  onNote: (note: WorldNote) => void
}) {
  const camera = useRef<SVGGElement>(null)
  const figure = useRef<SVGGElement>(null)
  const [miloDepth, setMiloDepth] = useState(() => depthOf(milo.position))
  const things = buildThings(save, taken, { onNote, seeThroughShop: miloDepth < SHOP_DEPTH })
  const { upgrades } = save

  useEffect(() => {
    milo.setBlocked((x, y) => isBlocked(x, y, upgrades))
  }, [milo, upgrades])

  useEffect(() => {
    let frame = 0
    let last = performance.now()
    let view = toScreen(milo.position.x, milo.position.y)

    const loop = (now: number) => {
      // A hidden tab pauses this loop; cap the catch-up so Milo doesn't teleport on return.
      const seconds = Math.min(0.1, (now - last) / 1000)
      last = now
      milo.tick(seconds)

      const [x, y] = toScreen(milo.position.x, milo.position.y)
      const ease = 1 - Math.exp(-seconds / CAMERA_LAG)
      view = [view[0] + (x - view[0]) * ease, view[1] + (y - view[1]) * ease]
      camera.current?.setAttribute(
        'transform',
        `translate(${(VIEW.width / 2 - view[0]).toFixed(2)} ${(VIEW.height * 0.58 - view[1]).toFixed(2)})`,
      )
      figure.current?.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${milo.facing} 1)`)
      figure.current?.classList.toggle('milo-walking', milo.walking)
      // Re-render only when he may have crossed in front of or behind something.
      setMiloDepth(Math.round(depthOf(milo.position) * 2) / 2)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [milo])

  function onGroundClick(event: MouseEvent) {
    const matrix = camera.current?.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    milo.strollTo(toTile(point.x, point.y))
  }

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      preserveAspectRatio="xMidYMid slice"
      className="scene h-full w-full"
      onClick={onGroundClick}
      role="img"
      aria-label="The shop and the street. Use the Send Milo button, or tap a sticky note, to collect notes."
    >
      <g ref={camera}>
        <Ground />
        {things.filter((t) => t.depth <= miloDepth).map((t) => <Fragment key={t.key}>{t.draw}</Fragment>)}
        <g ref={figure}>
          <MiloFigure carrying={milo.carrying.map((note) => note.color)} />
        </g>
        {things.filter((t) => t.depth > miloDepth).map((t) => <Fragment key={t.key}>{t.draw}</Fragment>)}
        {save.flights.map((flight) => (
          <TakeOff key={flight.id} leftAt={flight.leftAt} />
        ))}
      </g>
    </svg>
  )
}

/** Plays the take-off only for planes sent just now, not for every plane already out. */
function TakeOff({ leftAt }: { leftAt: number }) {
  const [justSent] = useState(() => Date.now() - leftAt < 3000)
  return justSent && <DepartingPlane />
}
