import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { itemInfo, nudgeItem, placeItem, whyNot } from '../logic/items'
import type { GameSave, Item, Spot } from '../logic/types'
import { shopRect, WORLD } from '../logic/world'
import { play } from '../save'
import { toScreen, toTile } from './iso'
import { cameraTransform, toWorld, VIEW } from './Scene'
import { World } from './World'

export interface Camera {
  x: number
  y: number
  zoom: number
}

/** How far a finger may slip and still count as a tap, in screen pixels. */
const SLIP = 7

interface Gesture {
  pointer: number
  /** The item under the finger, if it can be dragged. */
  item: Item | null
  start: { clientX: number; clientY: number }
  camera: Camera
  /** From the item's position to the finger, in scene pixels. */
  grip: { x: number; y: number }
  moved: boolean
}

const ARROWS: Record<string, [number, number]> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowDown: [0, 1],
  ArrowUp: [0, -1],
}

/** The shop with its roof off: drag items around, drag the ground to look around. */
export function DesignScene({
  save,
  camera,
  onCamera,
  selectedId,
  onSelect,
  onMessage,
}: {
  save: GameSave
  camera: Camera
  onCamera: (camera: Camera) => void
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** Says why something can't go there. Null clears it. */
  onMessage: (message: string | null) => void
}) {
  const cameraGroup = useRef<SVGGElement>(null)
  const gesture = useRef<Gesture | null>(null)
  /** An item being dragged. After the drop it stays here until the save has caught up. */
  const [drag, setDrag] = useState<{ id: string; at: Spot; droppedOn: Item[] | null } | null>(null)
  const shown = drag && (drag.droppedOn === null || drag.droppedOn === save.items) ? drag : null

  const world = useMemo(() => {
    const moving = shown && save.items.find((i) => i.id === shown.id)
    const problem = Boolean(shown && moving && whyNot(save, moving, shown.at))
    const items = shown ? save.items.map((i) => (i.id === shown.id ? { ...i, at: shown.at } : i)) : save.items
    return <World save={{ ...save, items }} designing={{ selectedId, problem }} />
  }, [save, shown, selectedId])

  /** The nearest spot of the right kind for a scene position: floor, or whichever wall is closer. */
  function spotAt(item: Item, x: number, y: number): Spot {
    const { group, w } = itemInfo(item.kind)
    if (group !== 'walls') return { on: 'floor', ...toTile(x, y) }
    const shop = shopRect(save.upgrades)
    const along = (x - toScreen(shop.x0 - 0.5, shop.y0 - 0.5)[0]) / 34
    const [on, from, size] = along < 0 ? (['left', shop.y0, shop.y1 - shop.y0] as const) : (['right', shop.x0, shop.x1 - shop.x0] as const)
    return { on, n: from + Math.min(size - w, Math.max(0, Math.round(Math.abs(along) - w / 2))) }
  }

  function drop(item: Item, at: Spot) {
    const problem = whyNot(save, item, at)
    onMessage(problem)
    if (problem) return setDrag(null)
    setDrag({ id: item.id, at, droppedOn: save.items })
    void play((s) => placeItem(s, item.id, at))
  }

  function onPointerDown(event: PointerEvent<SVGSVGElement>) {
    if (gesture.current || event.button !== 0) return
    const point = toWorld(cameraGroup.current, event)
    const id = (event.target as Element).closest('[data-item]')?.getAttribute('data-item')
    const item = save.items.find((i) => i.id === id) ?? null
    const [x, y] = item?.at?.on === 'floor' ? toScreen(item.at.x, item.at.y) : [point?.x ?? 0, point?.y ?? 0]
    gesture.current = {
      pointer: event.pointerId,
      item,
      start: { clientX: event.clientX, clientY: event.clientY },
      camera,
      grip: { x: (point?.x ?? 0) - x, y: (point?.y ?? 0) - y },
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    onMessage(null)
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (g?.pointer !== event.pointerId) return
    const dx = event.clientX - g.start.clientX
    const dy = event.clientY - g.start.clientY
    if (!g.moved && Math.hypot(dx, dy) < SLIP) return
    if (!g.moved && g.item) onSelect(g.item.id)
    g.moved = true
    const point = toWorld(cameraGroup.current, event)
    if (g.item && point) {
      setDrag({ id: g.item.id, at: spotAt(g.item, point.x - g.grip.x, point.y - g.grip.y), droppedOn: null })
    } else {
      const scale = cameraGroup.current?.getScreenCTM()?.a ?? 1
      onCamera(within({ ...g.camera, x: g.camera.x - dx / scale, y: g.camera.y - dy / scale }))
    }
  }

  function onPointerUp(event: PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (g?.pointer !== event.pointerId) return
    gesture.current = null
    if (g.moved) {
      if (g.item && drag) drop(g.item, drag.at)
      return
    }
    if (g.item) return onSelect(g.item.id)
    // A tap on the ground brings the chosen item there.
    const selected = save.items.find((i) => i.id === selectedId)
    const point = toWorld(cameraGroup.current, event)
    if (selected && point) drop(selected, spotAt(selected, point.x, point.y))
  }

  function onPointerCancel() {
    gesture.current = null
    setDrag(null)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') onSelect(null)
    const arrow = ARROWS[event.key]
    if (!arrow) return
    event.preventDefault()
    if (selectedId) void play((s) => nudgeItem(s, selectedId, ...arrow))
    else onCamera(within({ ...camera, x: camera.x + arrow[0] * 40, y: camera.y + arrow[1] * 40 }))
  }

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      preserveAspectRatio="xMidYMid slice"
      className="scene designing h-full w-full"
      tabIndex={0}
      role="application"
      aria-label="Shop designer. Arrow keys move the chosen item, or the view if nothing is chosen."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onKeyDown={onKeyDown}
    >
      <g ref={cameraGroup} transform={cameraTransform(camera)}>
        {world}
      </g>
    </svg>
  )
}

/** Keeps the view over the land. */
function within({ x, y, zoom }: Camera): Camera {
  const [left] = toScreen(0, WORLD.height)
  const [right] = toScreen(WORLD.width, 0)
  const [, bottom] = toScreen(WORLD.width, WORLD.height)
  return { x: Math.min(right, Math.max(left, x)), y: Math.min(bottom, Math.max(0, y)), zoom }
}
