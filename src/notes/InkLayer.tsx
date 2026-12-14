import { memo, useRef, useState, type PointerEvent } from 'react'
import { hitsStroke, strokePath, type Stroke } from './ink'

export type InkTool = 'pen' | 'highlighter' | 'eraser'

export interface PenSettings {
  tool: InkTool
  color: string
  /** Index into PEN_SIZES. */
  size: number
}

const ERASER_RADIUS = 8
/** Ignore touches this long after the pen lifts: it's usually the writing hand resting on the screen. */
const PALM_MS = 600

const StrokeShape = memo(function StrokeShape({ stroke }: { stroke: Stroke }) {
  return <path d={strokePath(stroke)} fill={stroke.color} opacity={stroke.tool === 'highlighter' ? 0.4 : 1} />
})

/** Finished strokes, drawn as vectors so they stay sharp at any scale. */
export function InkStrokes({ strokes, hidden }: { strokes: Stroke[]; hidden?: Set<Stroke> }) {
  return strokes.map((stroke, i) => (hidden?.has(stroke) ? null : <StrokeShape key={i} stroke={stroke} />))
}

/**
 * Drawing surface over a note. A pen or mouse always draws. Fingers draw only if `fingerDraws`;
 * otherwise they scroll, so a resting hand leaves no marks. Two fingers always scroll.
 */
export function InkLayer({
  strokes,
  active,
  tool,
  color,
  strokeSize,
  fingerDraws,
  onPenSeen,
  onDraw,
  onErase,
}: {
  strokes: Stroke[]
  active: boolean
  tool: InkTool
  color: string
  strokeSize: number
  fingerDraws: boolean
  onPenSeen: () => void
  /** `pageWidth` is the page's current layout width, needed when this is the note's first stroke. */
  onDraw: (stroke: Stroke, pageWidth: number) => void
  onErase: (erased: Set<Stroke>) => void
}) {
  const layer = useRef<HTMLDivElement>(null)
  const livePath = useRef<SVGPathElement>(null)
  const [erased, setErased] = useState<Set<Stroke>>(new Set())
  // Gesture state lives in refs: it changes on every pointer move and must not re-render the page.
  const gesture = useRef<
    | { kind: 'draw'; pointer: number; stroke: Stroke }
    | { kind: 'erase'; pointer: number; hit: Set<Stroke> }
    | { kind: 'scroll'; pointer: number; lastY: number }
    | null
  >(null)
  const fingers = useRef(new Set<number>())
  const penLiftedAt = useRef(-Infinity)

  function toPage(event: { clientX: number; clientY: number }): [number, number] {
    const box = layer.current!.getBoundingClientRect()
    const scale = box.width / layer.current!.offsetWidth
    return [(event.clientX - box.left) / scale, (event.clientY - box.top) / scale]
  }

  function addPoint(stroke: Stroke, event: { clientX: number; clientY: number; pressure: number }) {
    const [x, y] = toPage(event)
    const pressure = stroke.pressure ? event.pressure : 0.5
    stroke.points.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(pressure * 100) / 100)
  }

  function eraseAt(hit: Set<Stroke>, event: { clientX: number; clientY: number }) {
    const [x, y] = toPage(event)
    const before = hit.size
    for (const stroke of strokes) if (!hit.has(stroke) && hitsStroke(stroke, x, y, ERASER_RADIUS)) hit.add(stroke)
    if (hit.size !== before) setErased(new Set(hit))
  }

  const clearLive = () => livePath.current?.setAttribute('d', '')

  function down(event: PointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const isPen = event.pointerType === 'pen'
    const isTouch = event.pointerType === 'touch'
    if (isPen) onPenSeen()
    if (isTouch) {
      const current = gesture.current
      const penBusy = current !== null && !fingers.current.has(current.pointer)
      if (penBusy || event.timeStamp - penLiftedAt.current < PALM_MS) return
      fingers.current.add(event.pointerId)
    }
    layer.current!.setPointerCapture(event.pointerId)

    if (isTouch && (!fingerDraws || fingers.current.size > 1)) {
      // A second finger turns a stroke that was just starting into a scroll.
      clearLive()
      setErased(new Set())
      gesture.current = { kind: 'scroll', pointer: event.pointerId, lastY: event.clientY }
      return
    }
    // Bit 32 is the eraser end of the pen.
    if (tool === 'eraser' || (isPen && event.buttons & 32)) {
      const hit = new Set<Stroke>()
      gesture.current = { kind: 'erase', pointer: event.pointerId, hit }
      eraseAt(hit, event)
      return
    }
    const stroke: Stroke = { tool: tool as Stroke['tool'], color, size: strokeSize, points: [], pressure: isPen }
    gesture.current = { kind: 'draw', pointer: event.pointerId, stroke }
    addPoint(stroke, event)
    livePath.current?.setAttribute('fill', color)
    livePath.current?.setAttribute('opacity', tool === 'highlighter' ? '0.4' : '1')
    livePath.current?.setAttribute('d', strokePath(stroke))
  }

  function move(event: PointerEvent) {
    const current = gesture.current
    if (!current || current.pointer !== event.pointerId) return
    if (current.kind === 'scroll') {
      // The layer has `touch-action: none`, because browsers would otherwise also scroll under the pen.
      window.scrollBy(0, current.lastY - event.clientY)
      current.lastY = event.clientY
      return
    }
    // Pens report faster than the screen refreshes; use every sample for smooth curves.
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? []
    const samples = coalesced.length > 0 ? coalesced : [event.nativeEvent]
    if (current.kind === 'erase') {
      for (const sample of samples) eraseAt(current.hit, sample)
    } else {
      for (const sample of samples) addPoint(current.stroke, sample)
      livePath.current?.setAttribute('d', strokePath(current.stroke))
    }
  }

  function up(event: PointerEvent) {
    fingers.current.delete(event.pointerId)
    if (event.pointerType === 'pen') penLiftedAt.current = event.timeStamp
    const current = gesture.current
    if (!current || current.pointer !== event.pointerId) return
    gesture.current = null
    if (current.kind === 'draw') {
      onDraw(current.stroke, layer.current!.offsetWidth)
      clearLive()
    } else if (current.kind === 'erase') {
      if (current.hit.size > 0) onErase(current.hit)
      setErased(new Set())
    }
  }

  return (
    <div
      ref={layer}
      className="ink-layer"
      data-active={active || undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <svg aria-hidden="true">
        <InkStrokes strokes={strokes} hidden={erased} />
        <path ref={livePath} />
      </svg>
    </div>
  )
}
