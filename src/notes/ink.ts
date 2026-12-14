import { getStroke } from 'perfect-freehand'

/** One pen line. Coordinates are in page pixels; see Ink.width. */
export interface Stroke {
  tool: 'pen' | 'highlighter'
  color: string
  size: number
  /** Flat x, y, pressure triples (pressure 0–1). Flat because a page holds tens of thousands of points. */
  points: number[]
  /** True when a real pen reported pressure. Otherwise the line's width is guessed from its speed. */
  pressure: boolean
}

/** Everything drawn on one note. Kept in its own table so listing notes doesn't load every drawing. */
export interface Ink {
  noteId: string
  /**
   * Page width, in pixels, when the first stroke was drawn. From then on the page is always laid out at
   * this width and scaled to fit, so ink, text and ruled lines stay lined up on every screen.
   */
  width: number
  strokes: Stroke[]
}

export const PEN_SIZES = [
  { label: 'Fine', pen: 2.5, highlighter: 12 },
  { label: 'Medium', pen: 4, highlighter: 20 },
  { label: 'Thick', pen: 7, highlighter: 32 },
]

const round = (n: number) => Math.round(n * 10) / 10

/** SVG path for a stroke: the outline of the inked shape, meant to be filled. */
export function strokePath(stroke: Stroke): string {
  const { points, size, tool, pressure } = stroke
  const input: [number, number, number][] = []
  for (let i = 0; i < points.length; i += 3) input.push([points[i]!, points[i + 1]!, points[i + 2]!])
  const outline = getStroke(input, {
    size,
    thinning: tool === 'pen' ? 0.55 : 0,
    smoothing: 0.5,
    streamline: 0.4,
    simulatePressure: tool === 'pen' && !pressure,
    last: true,
  })
  if (outline.length === 0) return ''
  // Curve through the midpoints, which hides the corners between sampled points.
  let path = ''
  outline.forEach(([x = 0, y = 0], i) => {
    const [nx = 0, ny = 0] = outline[(i + 1) % outline.length]!
    path += `${i === 0 ? `M${round(x)} ${round(y)}Q` : ''}${round(x)} ${round(y)} ${round((x + nx) / 2)} ${round((y + ny) / 2)} `
  })
  return `${path}Z`
}

/** Does an eraser of this radius at (x, y) touch the stroke? */
export function hitsStroke(stroke: Stroke, x: number, y: number, radius: number): boolean {
  const { points } = stroke
  const reach = (radius + stroke.size / 2) ** 2
  for (let i = 0; i < points.length; i += 3) {
    const ax = points[i]!
    const ay = points[i + 1]!
    // Distance to the segment from this point to the next (or to the point itself, at the end).
    const bx = points[i + 3] ?? ax
    const by = points[i + 4] ?? ay
    const lengthSquared = (bx - ax) ** 2 + (by - ay) ** 2
    const t = lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / lengthSquared))
    if ((x - ax - t * (bx - ax)) ** 2 + (y - ay - t * (by - ay)) ** 2 <= reach) return true
  }
  return false
}

/** The lowest inked point, so the page can be tall enough to show it. */
export function inkBottom(strokes: Stroke[]): number {
  let bottom = 0
  for (const { points } of strokes) {
    for (let i = 1; i < points.length; i += 3) if (points[i]! > bottom) bottom = points[i]!
  }
  return bottom
}
