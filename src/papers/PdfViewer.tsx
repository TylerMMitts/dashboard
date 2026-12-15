import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react'
import type { Highlight, HighlightColor } from './types'

export const HIGHLIGHT_COLORS: { id: HighlightColor; label: string; fill: string }[] = [
  { id: 'yellow', label: 'Yellow', fill: 'rgb(246 214 72 / 0.45)' },
  { id: 'green', label: 'Green', fill: 'rgb(120 200 120 / 0.4)' },
  { id: 'blue', label: 'Blue', fill: 'rgb(110 170 230 / 0.4)' },
  { id: 'pink', label: 'Pink', fill: 'rgb(240 130 170 / 0.4)' },
]
const fillOf = (color: HighlightColor) => HIGHLIGHT_COLORS.find((c) => c.id === color)?.fill
type Rect = Highlight['rect']
type Size = { w: number; h: number }
type Loaded = { pdf: PDFDocumentProxy; sizes: Size[] } | { error: 'locked' | 'broken' } | null

/**
 * Shows a PDF page by page with pdf.js, which is loaded only when a paper is opened. Pages draw when they come near the
 * screen. Highlights are boxes over the page, in fractions of its size; with `drawing` set, dragging draws a new one.
 * Key it by file, since it reads the file once.
 */
export function PdfViewer({
  blob,
  zoom,
  highlights,
  selected,
  drawing,
  onSelect,
  onDraw,
  onPages,
}: {
  blob: Blob
  /** 1 fits the page to the width available. */
  zoom: number
  highlights: Highlight[]
  selected: string | null
  /** The color to highlight with, or null when not highlighting. */
  drawing: HighlightColor | null
  onSelect: (id: string) => void
  onDraw: (page: number, rect: Rect) => void
  onPages: (count: number) => void
}) {
  const [loaded, setLoaded] = useState<Loaded>(null)
  const [width, setWidth] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const reportPages = useEffectEvent(onPages)

  useEffect(() => {
    let cancelled = false
    let destroy = () => {}
    void (async () => {
      try {
        const pdfjs = await import('pdfjs-dist')
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
        const task = pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) })
        destroy = () => void task.destroy()
        if (cancelled) return destroy()
        const pdf = await task.promise
        const sizes = await Promise.all(
          Array.from({ length: pdf.numPages }, (_, i) =>
            pdf.getPage(i + 1).then((page) => {
              const v = page.getViewport({ scale: 1 })
              return { w: v.width, h: v.height }
            }),
          ),
        )
        if (cancelled) return
        setLoaded({ pdf, sizes })
        reportPages(pdf.numPages)
      } catch (error) {
        if (cancelled) return
        console.error('Could not open the PDF', error)
        setLoaded({ error: (error as Error)?.name === 'PasswordException' ? 'locked' : 'broken' })
      }
    })()
    return () => {
      cancelled = true
      destroy()
    }
  }, [blob])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={box} className="overflow-x-auto">
      {!loaded && <p className="py-10 text-center text-pencil">Opening the PDF…</p>}
      {loaded && 'error' in loaded && (
        <p role="alert" className="py-10 text-center">
          {loaded.error === 'locked'
            ? "This PDF is password-protected, so it can't be shown here. Open it in a new tab instead."
            : "This PDF couldn't be opened here. Try opening it in a new tab."}
        </p>
      )}
      {loaded && 'pdf' in loaded && width > 0 && (
        <div className="mx-auto grid gap-4" style={{ width: Math.max(200, Math.round(width * zoom)) }}>
          {loaded.sizes.map((size, i) => (
            <PdfPage
              key={i}
              pdf={loaded.pdf}
              number={i + 1}
              count={loaded.sizes.length}
              size={size}
              width={Math.max(200, Math.round(width * zoom))}
              highlights={highlights.filter((h) => h.page === i + 1)}
              selected={selected}
              drawing={drawing}
              onSelect={onSelect}
              onDraw={onDraw}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/** The most canvas pixels one page may use, so a big zoom on a tablet doesn't run out of memory. */
const MAX_PIXELS = 12_000_000

function PdfPage({
  pdf,
  number,
  count,
  size,
  width,
  highlights,
  selected,
  drawing,
  onSelect,
  onDraw,
}: {
  pdf: PDFDocumentProxy
  number: number
  count: number
  size: Size
  width: number
  highlights: Highlight[]
  selected: string | null
  drawing: HighlightColor | null
  onSelect: (id: string) => void
  onDraw: (page: number, rect: Rect) => void
}) {
  const wrapper = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [draft, setDraft] = useState<{ x0: number; y0: number; rect: Rect } | null>(null)
  const height = Math.round((width * size.h) / size.w)

  useEffect(() => {
    const el = wrapper.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), { rootMargin: '1000px 0px' })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Draws into a fresh canvas and swaps it in when done, so a zoom never shows a blank page.
  useEffect(() => {
    if (!near) return
    let cancelled = false
    let cancel = () => {}
    void (async () => {
      const page = await pdf.getPage(number)
      if (cancelled) return
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (width * height)))
      const viewport = page.getViewport({ scale: (width / size.w) * ratio })
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      canvas.className = 'block h-full w-full'
      const task = page.render({ canvas, viewport })
      cancel = () => task.cancel()
      try {
        await task.promise
        if (!cancelled) sheet.current?.replaceChildren(canvas)
      } catch {
        // Cancelled by a newer drawing.
      }
    })()
    return () => {
      cancelled = true
      cancel()
    }
  }, [near, pdf, number, width, height, size.w])

  const at = (event: PointerEvent) => {
    const r = event.currentTarget.getBoundingClientRect()
    return { x: Math.min(1, Math.max(0, (event.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (event.clientY - r.top) / r.height)) }
  }

  const drawProps = drawing
    ? {
        onPointerDown(event: PointerEvent<HTMLDivElement>) {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          const { x, y } = at(event)
          setDraft({ x0: x, y0: y, rect: { x, y, w: 0, h: 0 } })
        },
        onPointerMove(event: PointerEvent<HTMLDivElement>) {
          if (!draft) return
          const { x, y } = at(event)
          setDraft({ ...draft, rect: { x: Math.min(x, draft.x0), y: Math.min(y, draft.y0), w: Math.abs(x - draft.x0), h: Math.abs(y - draft.y0) } })
        },
        onPointerUp() {
          // A tap or a slip of the pen makes nothing.
          if (draft && draft.rect.w > 0.01 && draft.rect.h > 0.005) onDraw(number, draft.rect)
          setDraft(null)
        },
        onPointerCancel: () => setDraft(null),
      }
    : {}

  return (
    <figure ref={wrapper} className="m-0">
      <div className="relative bg-white shadow-[0_1px_4px_rgb(43_41_38/0.25)]" style={{ width, height }}>
        <div ref={sheet} className="absolute inset-0" aria-hidden="true" />
        <div
          className={`absolute inset-0 ${drawing ? 'cursor-crosshair touch-none' : ''}`}
          aria-label={drawing ? `Page ${number}: drag to highlight` : undefined}
          {...drawProps}
        >
          {highlights.map((h) => (
            <button
              key={h.id}
              id={`hl-${h.id}`}
              className={`absolute mix-blend-multiply ${drawing ? 'pointer-events-none' : 'cursor-pointer'} ${selected === h.id ? 'outline-2 outline-ink outline-dashed' : ''}`}
              style={{ left: `${h.rect.x * 100}%`, top: `${h.rect.y * 100}%`, width: `${h.rect.w * 100}%`, height: `${h.rect.h * 100}%`, background: fillOf(h.color) }}
              aria-label={`Highlight on page ${number}${h.comment ? `: ${h.comment}` : ''}`}
              onClick={() => onSelect(h.id)}
            />
          ))}
          {draft && (
            <div
              className="absolute border border-dashed border-ink mix-blend-multiply"
              style={{ left: `${draft.rect.x * 100}%`, top: `${draft.rect.y * 100}%`, width: `${draft.rect.w * 100}%`, height: `${draft.rect.h * 100}%`, background: fillOf(drawing!) }}
            />
          )}
        </div>
      </div>
      <figcaption className="mt-1 text-center text-sm text-pencil">
        Page {number} of {count}
      </figcaption>
    </figure>
  )
}
