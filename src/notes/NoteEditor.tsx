import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { FontOptions } from './FontOptions'
import { inkBottom, PEN_SIZES, type Ink, type Stroke } from './ink'
import { InkLayer } from './InkLayer'
import { GrowingText, NotePaper } from './NotePaper'
import { PageFrame } from './PageFrame'
import { fingersDraw, loadPen, savePen } from './penSettings'
import { PenTools } from './PenTools'
import { deleteNote, updateNote } from './repo'
import { completeStyle, PAGE_WIDTHS, SIZE_RANGE, type FontId } from './style'
import { StylePanel } from './StylePanel'
import type { Folder, Note } from './types'

type Draft = Pick<Note, 'title' | 'body' | 'style'> & { ink: Omit<Ink, 'noteId'> | null }
type Change = Partial<Omit<Draft, 'ink'>> & { ink?: Omit<Ink, 'noteId'> }

const SAVE_DELAY_MS = 400
/** Blank page kept below the lowest handwriting, so there's always room to continue. */
const ROOM_BELOW_INK = 320

/**
 * One open note. Render it with `key={note.id}`: it copies the note into local state when it mounts,
 * shows edits at once, and saves them shortly after the last change and whenever it might be closed.
 */
export function NoteEditor({
  note,
  initialInk,
  folders,
  onClose,
}: {
  note: Note
  initialInk: Ink | null
  folders: Folder[]
  onClose: () => void
}) {
  const [draft, setDraft] = useState<Draft>(() => ({
    title: note.title,
    body: note.body,
    style: note.style,
    ink: initialInk && { width: initialInk.width, strokes: initialInk.strokes },
  }))
  // Open a purely handwritten note ready for the pen.
  const [mode, setMode] = useState<'type' | 'write'>(initialInk && !note.body ? 'write' : 'type')
  const [pen, setPen] = useState(loadPen)
  const [history, setHistory] = useState<{ past: Stroke[][]; future: Stroke[][] }>({ past: [], future: [] })
  const [styling, setStyling] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const unsaved = useRef<Change>({})
  const timer = useRef<number | undefined>(undefined)

  const style = completeStyle(draft.style)
  const strokes = draft.ink?.strokes ?? []

  const flush = useCallback(async () => {
    clearTimeout(timer.current)
    const change = unsaved.current
    if (Object.keys(change).length === 0) return
    unsaved.current = {}
    try {
      await updateNote(note.id, change)
      setSaveFailed(false)
    } catch (error) {
      console.error('Could not save the note', error)
      unsaved.current = { ...change, ...unsaved.current } // keep it, so the next edit retries
      setSaveFailed(true)
    }
  }, [note.id])

  useEffect(() => {
    const onHide = () => void flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onHide)
      void flush()
    }
  }, [flush])

  function edit(change: Change) {
    setDraft((current) => ({ ...current, ...change }))
    unsaved.current = { ...unsaved.current, ...change }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS)
  }

  function setStrokes(next: Stroke[], pageWidth = draft.ink?.width ?? 0) {
    edit({ ink: { width: draft.ink?.width ?? pageWidth, strokes: next } })
  }

  function changeStrokes(next: Stroke[], pageWidth?: number) {
    setHistory({ past: [...history.past, strokes].slice(-100), future: [] })
    setStrokes(next, pageWidth)
  }

  function undo() {
    const previous = history.past.at(-1)
    if (!previous) return
    setHistory({ past: history.past.slice(0, -1), future: [strokes, ...history.future] })
    setStrokes(previous)
  }

  function redo() {
    const [next, ...future] = history.future
    if (!next) return
    setHistory({ past: [...history.past, strokes], future })
    setStrokes(next)
  }

  function changePen(change: Partial<typeof pen>) {
    const next = { ...pen, ...change }
    setPen(next)
    savePen(next)
  }

  function startWriting() {
    ;(document.activeElement as HTMLElement | null)?.blur() // hides the on-screen keyboard
    setMode('write')
  }

  /** Touching the page with a pen while typing switches to handwriting. */
  function onPagePointerDown(event: PointerEvent) {
    if (event.pointerType !== 'pen' || mode === 'write') return
    event.preventDefault()
    if (!pen.penSeen) changePen({ penSeen: true })
    startWriting()
  }

  return (
    <div className={styling ? 'grid items-start gap-6 md:grid-cols-[17rem_minmax(0,1fr)]' : ''}>
      {styling && (
        <StylePanel
          style={style}
          folder={folders.find((folder) => folder.id === note.folderId)}
          onChange={(next) => edit({ style: next })}
          onClose={() => setStyling(false)}
        />
      )}

      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <button className="btn" onClick={onClose}>
            ← Back
          </button>
          <label className="field min-w-32 flex-1 sm:max-w-56">
            <span className="sr-only">Folder</span>
            <select
              value={note.folderId ?? ''}
              onChange={(e) => void updateNote(note.id, { folderId: e.target.value || null })}
            >
              <option value="">No folder</option>
              {folders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.parentId ? `– ${folder.name}` : folder.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn" aria-expanded={styling} onClick={() => setStyling(!styling)}>
            Style
          </button>
          {confirmingDelete ? (
            <span className="ml-auto flex flex-wrap items-center gap-2">
              Delete for good?
              <button className="btn btn-main" onClick={() => void deleteNote(note.id).then(onClose)}>
                Delete
              </button>
              <button className="btn" onClick={() => setConfirmingDelete(false)}>
                Keep it
              </button>
            </span>
          ) : (
            <button className="btn btn-quiet ml-auto" onClick={() => setConfirmingDelete(true)}>
              Delete…
            </button>
          )}
        </div>

        <div className="note-tools">
          <div className="flex gap-1.5" role="group" aria-label="Input">
            <button className="chip px-3" aria-pressed={mode === 'type'} onClick={() => setMode('type')}>
              Keyboard
            </button>
            <button className="chip px-3" aria-pressed={mode === 'write'} onClick={startWriting}>
              Handwriting
            </button>
          </div>
          {mode === 'type' ? (
            <div className="flex flex-wrap items-center gap-2">
              <label className="field w-48">
                <span className="sr-only">Font</span>
                <select
                  value={style.font}
                  onChange={(e) => edit({ style: { ...style, font: e.target.value as FontId } })}
                >
                  <FontOptions />
                </select>
              </label>
              <button
                className="btn"
                aria-label="Smaller text"
                disabled={style.fontSize <= SIZE_RANGE.min}
                onClick={() => edit({ style: { ...style, fontSize: style.fontSize - 1 } })}
              >
                A−
              </button>
              <span className="min-w-6 text-center">{style.fontSize}</span>
              <button
                className="btn"
                aria-label="Larger text"
                disabled={style.fontSize >= SIZE_RANGE.max}
                onClick={() => edit({ style: { ...style, fontSize: style.fontSize + 1 } })}
              >
                A+
              </button>
            </div>
          ) : (
            <PenTools
              pen={pen}
              onPen={changePen}
              fingerDraws={fingersDraw(pen)}
              onFingerDraws={(on) => changePen({ fingerDraws: on })}
              canUndo={history.past.length > 0}
              canRedo={history.future.length > 0}
              onUndo={undo}
              onRedo={redo}
            />
          )}
        </div>

        {saveFailed && (
          <p role="alert" className="mb-3 bg-sticky px-3 py-1">
            Your last changes aren't saved. Keep this page open and copy your text somewhere safe.
          </p>
        )}

        <PageFrame maxWidth={PAGE_WIDTHS[style.pageWidth].css} layoutWidth={draft.ink?.width ?? null}>
          <div onPointerDownCapture={onPagePointerDown}>
            <NotePaper
              style={style}
              minHeight={strokes.length > 0 ? inkBottom(strokes) + ROOM_BELOW_INK : undefined}
              title={
                <GrowingText
                  label="Title"
                  placeholder="Untitled note"
                  value={draft.title}
                  autoFocus={!note.title && !note.body && !initialInk}
                  onChange={(title) => edit({ title: title.replace(/\n/g, ' ') })}
                />
              }
              ink={
                <InkLayer
                  strokes={strokes}
                  active={mode === 'write'}
                  tool={pen.tool}
                  color={pen.color}
                  strokeSize={PEN_SIZES[pen.size]![pen.tool === 'highlighter' ? 'highlighter' : 'pen']}
                  fingerDraws={fingersDraw(pen)}
                  onPenSeen={() => {
                    if (!pen.penSeen) changePen({ penSeen: true })
                  }}
                  onDraw={(stroke, pageWidth) => changeStrokes([...strokes, stroke], pageWidth)}
                  onErase={(erased) => changeStrokes(strokes.filter((s) => !erased.has(s)))}
                />
              }
            >
              <GrowingText
                label="Note"
                placeholder={mode === 'type' ? 'Start writing…' : ' '}
                value={draft.body}
                onChange={(body) => edit({ body })}
              />
            </NotePaper>
          </div>
        </PageFrame>
      </div>
    </div>
  )
}
