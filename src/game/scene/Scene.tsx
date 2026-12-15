import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { heroName } from '../logic/hero'
import { solidRects } from '../logic/items'
import type { Milo } from '../logic/milo'
import { JOBS, staffState, type JobId } from '../logic/staff'
import type { Flight, GameSave, Plane, WorldNote } from '../logic/types'
import type { Walker } from '../logic/walker'
import { buildings, FOLDING_TABLE, holds, makeCanStep, MILO_START, type Point, type SaleSign } from '../logic/world'
import { useWorkday } from '../staffClock'
import { MiloFigure, StaffFigure } from './art'
import { Crew } from './crew'
import { toScreen, toTile } from './iso'
import { PlaneDrawing } from './PlaneDrawing'
import { Tappable, World, type Person } from './World'

/** Size of the window into the world, in scene pixels. */
export const VIEW = { width: 720, height: 440 }

/** The street and shop, without interaction: Milo waits by the door. For the Dashboard. */
export function StillScene({ save }: { save: GameSave }) {
  return (
    <svg
      viewBox="-280 60 760 460"
      className="scene w-full"
      role="img"
      aria-label={`${heroName(save)} outside the shop. ${save.worldNotes.length} sticky notes on the grass.`}
    >
      <World
        save={save}
        people={[{
          key: 'milo',
          at: MILO_START,
          draw: (
            <g transform={`translate(${toScreen(MILO_START.x, MILO_START.y).join(' ')})`} className="milo-idle">
              <MiloFigure carrying={[]} />
            </g>
          ),
        }]}
      />
    </svg>
  )
}

/** Seconds for the camera to close about two thirds of its distance. */
const CAMERA_LAG = 0.45
/** Indoors the camera eases back a little, so the whole room fits. */
const INDOOR_ZOOM = 0.88

const placeFigure = (figure: SVGGElement, walker: Walker) => {
  const [x, y] = toScreen(walker.position.x, walker.position.y)
  figure.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${walker.facing} 1)`)
  figure.classList.toggle('milo-walking', walker.walking)
}

type FindWalker = () => Walker | undefined

/** The figures on screen and who each one follows, for the animation loop. */
class Figures {
  private shown = new Map<SVGGElement, FindWalker>()

  add(figure: SVGGElement, find: FindWalker) {
    this.shown.set(figure, find)
    this.place(figure, find)
    return () => void this.shown.delete(figure)
  }

  placeAll() {
    this.shown.forEach((find, figure) => this.place(figure, find))
  }

  private place(figure: SVGGElement, find: FindWalker) {
    const walker = find()
    if (walker) placeFigure(figure, walker)
  }
}

/** Going through a door moves a figure to another parent, so it's placed before it's first painted. */
function Figure({ figures, find, children }: { figures: Figures; find: FindWalker; children: ReactNode }) {
  const element = useRef<SVGGElement>(null)
  useLayoutEffect(() => figures.add(element.current!, find))
  return <g ref={element}>{children}</g>
}

const halfTile = (p: Point): Point => ({ x: Math.round(p.x * 2) / 2, y: Math.round(p.y * 2) / 2 })

/**
 * The live world. React draws things that change rarely. Milo and the camera move every frame, so the
 * animation loop writes their transforms straight to the DOM instead of re-rendering.
 */
export function Scene({
  save,
  milo,
  taken,
  onNote,
  onFold,
  onBin,
  onPlane,
  onSign,
  onBench,
  onWorker,
  onHiring,
  onFactory,
  justFolded,
  pinned,
}: {
  save: GameSave
  milo: Milo
  /** Notes already in Milo's hands. They stay in the save until he deposits them. */
  taken: Set<string>
  onNote: (note: WorldNote) => void
  /** Tapping the folding table in the shop. */
  onFold: () => void
  /** A plane folded just now, which rises off the table. */
  justFolded: string | null
  /** Tapping the recycling bin. */
  onBin: () => void
  /** Tapping a parked plane. */
  onPlane: (plane: Plane) => void
  /** Tapping a for-sale sign. */
  onSign: (sign: SaleSign) => void
  /** Tapping the workbench in the Plane Workshop. */
  onBench: () => void
  /** Tapping someone who works here. */
  onWorker: (job: JobId) => void
  /** Tapping the hiring board on the shop. */
  onHiring: () => void
  /** Tapping the Factory Floor across the side street. */
  onFactory: () => void
  /** A little window pinned above something in the world. It follows that spot as the camera moves. */
  pinned?: Pinned | null
}) {
  const camera = useRef<SVGGElement>(null)
  const [figures] = useState(() => new Figures())
  /** Where everyone is, by key. Milo is always there; staff appear once the loop has placed them. */
  const [spots, setSpots] = useState<Record<string, Point>>(() => ({ milo: halfTile(milo.position) }))
  /** The note the runner has picked up, and whether it's still in hand. */
  const [load, setLoad] = useState<{ id: string; inHand: boolean } | null>(null)
  const [crew] = useState(
    () =>
      new Crew({
        pickUp: (id) => setLoad({ id, inHand: true }),
        drop: () => setLoad((old) => old && { ...old, inHand: false }),
        newClaim: () => setLoad(null),
      }),
  )
  const pin = useRef<HTMLDivElement>(null)
  const pinAt = useRef<Pinned['at'] | null>(null)
  /** Where the pinned window points now: a fixed spot, or wherever a worker has walked to. */
  const placePin = useCallback(() => {
    const at = pinAt.current
    if (at && 'worker' in at) {
      const walker = crew.get(at.worker)
      placePinned(pin.current, camera.current, walker ? [walker.position.x, walker.position.y, at.z] : null)
    } else placePinned(pin.current, camera.current, at)
  }, [crew])
  useLayoutEffect(() => {
    pinAt.current = pinned?.at ?? null
    placePin()
  })
  const today = useWorkday()
  const latest = useRef(save)
  useEffect(() => {
    latest.current = save
  })
  /** Kept between renders, so a purchase doesn't make the camera jump. */
  const lens = useRef<{ x: number; y: number; zoom: number } | null>(null)
  const { upgrades, items } = save
  // Every save brings new arrays, so compare what's in them: routes change only when something solid does.
  const solid = JSON.stringify([upgrades, solidRects(items)])
  const canStep = useMemo(() => makeCanStep(...(JSON.parse(solid) as Parameters<typeof makeCanStep>)), [solid])

  useEffect(() => {
    milo.setWorld(canStep)
    crew.setWorld(canStep)
  }, [milo, crew, canStep])

  useEffect(() => {
    const standing = buildings(upgrades)
    let frame = 0
    let last = performance.now()

    const loop = (now: number) => {
      // A hidden tab pauses this loop; cap the catch-up so Milo doesn't teleport on return.
      const seconds = Math.min(0.1, (now - last) / 1000)
      last = now
      milo.tick(seconds)
      crew.tick(latest.current, canStep, seconds, now)

      const [x, y] = toScreen(milo.position.x, milo.position.y)
      const ease = 1 - Math.exp(-seconds / CAMERA_LAG)
      const indoors = standing.some((b) => holds(b.rect, milo.tile))
      const goal = { x, y: y - 35, zoom: indoors ? INDOOR_ZOOM : 1 }
      const from = lens.current ?? goal
      lens.current = {
        x: from.x + (goal.x - from.x) * ease,
        y: from.y + (goal.y - from.y) * ease,
        zoom: from.zoom + (goal.zoom - from.zoom) * ease,
      }
      camera.current?.setAttribute('transform', cameraTransform(lens.current))
      placePin()
      const next: Record<string, Point> = { milo: halfTile(milo.position) }
      for (const { job } of latest.current.employees) {
        const walker = crew.get(job)
        if (walker) next[job] = halfTile(walker.position)
      }
      figures.placeAll()
      // Re-render only when someone may have crossed in front of or behind something.
      setSpots((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next))
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [milo, crew, figures, upgrades, canStep, placePin])

  const carried = load?.inHand && save.worldNotes.find((n) => n.id === load.id)
  const hidden = load ? new Set(taken).add(load.id) : taken
  const staff: Person[] = save.employees.flatMap((e) => {
    const at = spots[e.job]
    if (!at || !e.on) return []
    const { mood } = staffState(save, e, today)
    return {
      key: e.job,
      at,
      draw: (
        <Figure figures={figures} find={() => crew.get(e.job)}>
          <Tappable label={`${e.name}, ${JOBS[e.job].name.toLowerCase()}`} onTap={() => onWorker(e.job)}>
            <StaffFigure job={e.job} color={e.color} mood={mood} carrying={e.job === 'runner' && carried ? [carried.color] : undefined} />
            {/* A bigger, invisible target for fingers. */}
            <rect x="-20" y="-74" width="40" height="80" fill="transparent" stroke="none" />
          </Tappable>
        </Figure>
      ),
    }
  })

  function onGroundClick(event: MouseEvent) {
    const point = toWorld(camera.current, event)
    if (point) milo.strollTo(toTile(point.x, point.y))
  }

  return (
    <>
      <svg
        viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
        preserveAspectRatio="xMidYMid slice"
        className="scene h-full w-full"
        onClick={onGroundClick}
        role="img"
        aria-label={`The shop and the street. Use the Send ${heroName(save)} button, or tap a sticky note, to collect notes.`}
      >
        <g ref={camera}>
          <World
            save={save}
            hiddenNotes={hidden}
            onNote={onNote}
            onEnter={(building) => milo.strollTo(building.door.inside)}
            onFold={onFold}
            onBin={onBin}
          onPlane={onPlane}
          onSign={onSign}
          onBench={onBench}
          onHiring={onHiring}
          onFactory={onFactory}
            people={[
              {
                key: 'milo',
                at: spots.milo!,
                draw: (
                  <Figure figures={figures} find={() => milo}>
                    <MiloFigure carrying={milo.carrying.map((note) => note.color)} />
                  </Figure>
                ),
              },
              ...staff,
            ]}
          />
          {justFolded && <FreshPlane key={justFolded} plane={save.planes.find((p) => p.id === justFolded)} />}
          {save.flights.map((flight) => (
            <TakeOff key={flight.id} flight={flight} save={save} />
          ))}
        </g>
      </svg>
      {pinned && (
        <div
          ref={pin}
          className="scene-pin"
          role="dialog"
          aria-label={pinned.label}
          onKeyDown={(event) => event.key === 'Escape' && pinned.onClose()}
        >
          <div className="scene-pin-head">
            <h3 className="min-w-0 flex-1 font-brush text-2xl leading-tight">{pinned.label}</h3>
            <button className="scene-pin-close" aria-label="Close" onClick={pinned.onClose}>
              ×
            </button>
          </div>
          <div className="scene-pin-body">{pinned.children}</div>
          <span className="scene-pin-tail" aria-hidden="true" />
        </div>
      )}
    </>
  )
}

export interface Pinned {
  /** The spot it points at (tile x, tile y, and height), or a worker to follow at a height above their feet. */
  at: Spot3 | { worker: JobId; z: number }
  /** Its title, shown in its header. */
  label: string
  children: ReactNode
  onClose: () => void
}

/** Keeps the pinned window just above its spot, inside the scene, with its tail pointing at the spot. */
type Spot3 = [x: number, y: number, z: number]

function placePinned(box: HTMLDivElement | null, camera: SVGGElement | null, at: Spot3 | null) {
  const matrix = camera?.getScreenCTM()
  const frame = box?.parentElement?.getBoundingClientRect()
  if (!box || !matrix || !frame || !at) return
  const spot = new DOMPoint(...toScreen(...at)).matrixTransform(matrix)
  const x = spot.x - frame.left
  const y = spot.y - frame.top
  const { offsetWidth: w, offsetHeight: h } = box
  const margin = 8
  const gap = 14
  const across = (from: number, size: number, room: number) => Math.min(room - size - margin, Math.max(margin, from))
  // Above the spot, else below, else beside it: the first that fits without covering it.
  const sides = [
    { side: 'above', fits: y - h - gap >= margin, left: across(x - w / 2, w, frame.width), top: y - h - gap },
    { side: 'below', fits: y + gap + h <= frame.height - margin, left: across(x - w / 2, w, frame.width), top: y + gap },
    { side: 'right', fits: x + gap + w <= frame.width - margin, left: x + gap, top: across(y - h / 2, h, frame.height) },
    { side: 'left', fits: x - gap - w >= margin, left: x - gap - w, top: across(y - h / 2, h, frame.height) },
  ]
  const place = sides.find((s) => s.fits) ?? { ...sides[0]!, top: margin }
  box.style.transform = `translate(${place.left.toFixed(1)}px, ${place.top.toFixed(1)}px)`
  box.dataset.side = place.side
  const tail = box.lastElementChild as HTMLElement | null
  if (!tail) return
  const sideways = place.side === 'left' || place.side === 'right'
  tail.style.left = sideways ? '' : `${Math.min(w - 18, Math.max(18, x - place.left)).toFixed(1)}px`
  tail.style.top = sideways ? `${Math.min(h - 18, Math.max(18, y - place.top)).toFixed(1)}px` : ''
}

/** A plane just folded rises off the folding table and drifts out toward its space. */
function FreshPlane({ plane }: { plane: Plane | undefined }) {
  if (!plane) return null
  return (
    <g transform={`translate(${toScreen(FOLDING_TABLE.x0, FOLDING_TABLE.y0, 0.7).join(' ')})`}>
      <g className="fresh-plane">
        <PlaneDrawing plane={plane} />
      </g>
    </g>
  )
}

/** Plays the take-off only for planes sent just now, not for every plane already out. */
function TakeOff({ flight, save }: { flight: Flight; save: GameSave }) {
  const [justSent] = useState(() => Date.now() - flight.leftAt < 3000)
  if (!justSent) return null
  return flight.planeIds.map((id, i) => {
    const plane = save.planes.find((p) => p.id === id)
    return (
      plane && (
        <g key={id} transform={`translate(${toScreen(11 - i * 0.8, 5 + i, 1.4).join(' ')})`}>
          <g className="departing-plane">
            <PlaneDrawing plane={plane} />
          </g>
        </g>
      )
    )
  })
}

/** Puts a scene position in the middle of the window. */
export const cameraTransform = ({ x, y, zoom }: { x: number; y: number; zoom: number }) =>
  `translate(${VIEW.width / 2} ${VIEW.height / 2}) scale(${zoom.toFixed(4)}) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`

/** Where a tap landed, in scene pixels. */
export function toWorld(camera: SVGGElement | null, { clientX, clientY }: { clientX: number; clientY: number }): DOMPoint | null {
  const matrix = camera?.getScreenCTM()
  return matrix ? new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse()) : null
}
