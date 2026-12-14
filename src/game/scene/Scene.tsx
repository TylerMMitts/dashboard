import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { heroName } from '../logic/hero'
import { solidRects } from '../logic/items'
import type { Milo } from '../logic/milo'
import type { Flight, GameSave, WorldNote } from '../logic/types'
import { buildings, holds, makeCanStep, MILO_START, type Point } from '../logic/world'
import { MiloFigure } from './art'
import { toScreen, toTile } from './iso'
import { PlaneDrawing } from './PlaneDrawing'
import { World } from './World'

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
        milo={{
          at: MILO_START,
          draw: (
            <g transform={`translate(${toScreen(MILO_START.x, MILO_START.y).join(' ')})`} className="milo-idle">
              <MiloFigure carrying={[]} />
            </g>
          ),
        }}
      />
    </svg>
  )
}

/** Seconds for the camera to close about two thirds of its distance. */
const CAMERA_LAG = 0.45
/** Indoors the camera eases back a little, so the whole room fits. */
const INDOOR_ZOOM = 0.88

const placeFigure = (figure: SVGGElement, milo: Milo) => {
  const [x, y] = toScreen(milo.position.x, milo.position.y)
  figure.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${milo.facing} 1)`)
  figure.classList.toggle('milo-walking', milo.walking)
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
}: {
  save: GameSave
  milo: Milo
  /** Notes already in Milo's hands. They stay in the save until he deposits them. */
  taken: Set<string>
  onNote: (note: WorldNote) => void
}) {
  const camera = useRef<SVGGElement>(null)
  const figure = useRef<SVGGElement>(null)
  const [at, setAt] = useState(() => halfTile(milo.position))
  /** Kept between renders, so a purchase doesn't make the camera jump. */
  const lens = useRef<{ x: number; y: number; zoom: number } | null>(null)
  const { upgrades, items } = save

  useEffect(() => {
    milo.setWorld(makeCanStep(upgrades, solidRects(items)))
  }, [milo, upgrades, items])

  useEffect(() => {
    const standing = buildings(upgrades)
    let frame = 0
    let last = performance.now()

    const loop = (now: number) => {
      // A hidden tab pauses this loop; cap the catch-up so Milo doesn't teleport on return.
      const seconds = Math.min(0.1, (now - last) / 1000)
      last = now
      milo.tick(seconds)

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
      if (figure.current) placeFigure(figure.current, milo)
      // Re-render only when he may have crossed in front of or behind something.
      const next = halfTile(milo.position)
      setAt((old) => (old.x === next.x && old.y === next.y ? old : next))
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [milo, upgrades])

  function onGroundClick(event: MouseEvent) {
    const point = toWorld(camera.current, event)
    if (point) milo.strollTo(toTile(point.x, point.y))
  }

  return (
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
          hiddenNotes={taken}
          onNote={onNote}
          onEnter={(building) => milo.strollTo(building.door.inside)}
          milo={{
            at,
            draw: (
              // Going through a door moves this to another parent, so it's placed as soon as it appears.
              <g
                ref={(element) => {
                  figure.current = element
                  if (element) placeFigure(element, milo)
                }}
              >
                <MiloFigure carrying={milo.carrying.map((note) => note.color)} />
              </g>
            ),
          }}
        />
        {save.flights.map((flight) => (
          <TakeOff key={flight.id} flight={flight} save={save} />
        ))}
      </g>
    </svg>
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
