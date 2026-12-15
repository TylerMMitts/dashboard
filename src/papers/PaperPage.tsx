import { useEffect, useRef, useState, type ReactNode } from 'react'
import { paperFolderLink } from './PaperBrowser'
import { HIGHLIGHT_COLORS, PdfViewer } from './PdfViewer'
import {
  addHighlight,
  deleteHighlight,
  deletePaper,
  inReadingOrder,
  notePageCount,
  parseTags,
  removePaperFile,
  setPaperFile,
  STATUSES,
  updateHighlight,
  updatePaper,
} from './repo'
import type { Highlight, HighlightColor, Paper, PaperFolder } from './types'
import { usePaperFile } from './usePapers'

const ZOOMS = [0.6, 0.8, 1, 1.25, 1.5, 2]

/** One open paper. Key it by the paper's id: text fields keep their own copy while typing and save as they change. */
export function PaperPage({ paper, folders }: { paper: Paper; folders: PaperFolder[] }) {
  const blob = usePaperFile(paper.id)
  const [selected, setSelected] = useState<string | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [drawing, setDrawing] = useState<HighlightColor | null>(null)
  const [color, setColor] = useState<HighlightColor>('yellow')
  const [zoom, setZoom] = useState(1)
  const [problem, setProblem] = useState('')
  const [deleting, setDeleting] = useState(false)
  const picker = useRef<HTMLInputElement>(null)

  function select(id: string) {
    setSelected(id)
    document.getElementById(`note-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  async function attach(file: File | undefined) {
    if (!file) return
    if (paper.highlights.length > 0 && !window.confirm(`Replace the PDF? Its ${paper.highlights.length} highlights will be deleted.`)) return
    try {
      await setPaperFile(paper.id, file)
      setProblem('')
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That file couldn't be saved.")
    }
  }

  function openInTab() {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-start gap-3">
        <a className="crumb" href={paperFolderLink(paper.folderId)}>
          ← {folders.find((f) => f.id === paper.folderId)?.name ?? 'Grad School'}
        </a>
      </div>
      <TitleField paper={paper} />

      <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <section className="sketch min-w-0 bg-sheet p-3 sm:p-4" aria-label="PDF">
          {paper.file ? (
            <>
              <div className="sticky top-0 z-10 -mx-3 -mt-3 mb-3 flex flex-wrap items-center gap-2 bg-sheet/95 px-3 py-2 sm:-mx-4 sm:-mt-4 sm:px-4">
                <button className="chip px-3" aria-pressed={drawing !== null} onClick={() => setDrawing(drawing ? null : color)}>
                  {drawing ? 'Highlighting: drag on a page' : 'Highlight'}
                </button>
                <span className="flex gap-1" role="group" aria-label="Highlight color">
                  {HIGHLIGHT_COLORS.map((c) => (
                    <button
                      key={c.id}
                      className="chip size-9 p-0"
                      style={{ background: c.fill }}
                      aria-pressed={color === c.id}
                      aria-label={c.label}
                      onClick={() => {
                        setColor(c.id)
                        if (drawing) setDrawing(c.id)
                      }}
                    />
                  ))}
                </span>
                <span className="ml-auto flex items-center gap-1">
                  <button className="btn" aria-label="Zoom out" disabled={zoom <= ZOOMS[0]!} onClick={() => setZoom(ZOOMS[Math.max(0, ZOOMS.indexOf(zoom) - 1)]!)}>
                    −
                  </button>
                  <button className="btn" onClick={() => setZoom(1)} aria-label="Fit to width">
                    {Math.round(zoom * 100)}%
                  </button>
                  <button className="btn" aria-label="Zoom in" disabled={zoom >= ZOOMS.at(-1)!} onClick={() => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(zoom) + 1)]!)}>
                    +
                  </button>
                </span>
              </div>
              {blob === undefined && <p className="py-10 text-center text-pencil">Opening the PDF…</p>}
              {blob === null && <p role="alert">The PDF for this paper is missing. Attach it again below.</p>}
              {blob && (
                <PdfViewer
                  key={`${paper.file.name}-${paper.file.size}`}
                  blob={blob}
                  zoom={zoom}
                  highlights={paper.highlights}
                  selected={selected}
                  drawing={drawing}
                  onSelect={select}
                  onDraw={(page, rect) =>
                    void addHighlight(paper.id, { page, rect, color }).then((id) => {
                      setSelected(id)
                      setFresh(id)
                    })
                  }
                  onPages={(count) => count !== paper.file?.pages && void notePageCount(paper.id, count)}
                />
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-base">
                <span className="mr-auto text-pencil [overflow-wrap:anywhere]">
                  {paper.file.name}, {(paper.file.size / 1024 / 1024).toFixed(1)} MB
                </span>
                <button className="btn" onClick={openInTab} disabled={!blob}>
                  Open in a new tab
                </button>
                <button className="btn" onClick={() => picker.current?.click()}>
                  Replace PDF
                </button>
                <Confirm label="Remove PDF" question={`Remove the PDF${paper.highlights.length ? ` and its ${paper.highlights.length} highlights` : ''}?`} onYes={() => removePaperFile(paper.id)} />
              </div>
            </>
          ) : (
            <div className="py-8 text-center">
              <p className="mb-3 text-pencil">No PDF attached.</p>
              <button className="btn btn-main" onClick={() => picker.current?.click()}>
                Attach a PDF
              </button>
            </div>
          )}
          {problem && (
            <p role="alert" className="mt-2 bg-sticky px-3 py-1">
              {problem}
            </p>
          )}
          <input
            ref={picker}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={(e) => {
              void attach(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </section>

        <aside className="grid content-start gap-6 xl:order-none">
          <Details paper={paper} folders={folders} />
          <Card title="Summary and notes">
            <SavedText
              label="Summary and notes"
              initial={paper.summary}
              rows={8}
              placeholder="What it argues, how, and what you think of it."
              onSave={(summary) => updatePaper(paper.id, { summary })}
            />
          </Card>
          {paper.file && (
            <Card title="Margin notes">
              {paper.highlights.length === 0 && <p className="text-base text-pencil">Press Highlight, then drag over part of a page to mark it and write a note beside it.</p>}
              <ul className="grid gap-3">
                {inReadingOrder(paper.highlights).map((h) => (
                  <MarginNote
                    key={h.id}
                    paperId={paper.id}
                    highlight={h}
                    selected={selected === h.id}
                    focus={fresh === h.id}
                    onShow={() => {
                      setSelected(h.id)
                      document.getElementById(`hl-${h.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
                    }}
                  />
                ))}
              </ul>
            </Card>
          )}
          <div>
            {deleting ? (
              <div className="flex flex-wrap items-center gap-2">
                <p>Delete this paper{paper.file ? ', its PDF' : ''} and its notes for good?</p>
                <button className="btn btn-main" onClick={() => void deletePaper(paper.id).then(() => (window.location.hash = paperFolderLink(paper.folderId)))}>
                  Yes, delete
                </button>
                <button className="btn" onClick={() => setDeleting(false)}>
                  Keep it
                </button>
              </div>
            ) : (
              <button className="btn btn-quiet" onClick={() => setDeleting(true)}>
                Delete paper…
              </button>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sketch bg-sheet p-4">
      <h2 className="mb-2 text-2xl">{title}</h2>
      {children}
    </section>
  )
}

function TitleField({ paper }: { paper: Paper }) {
  const [title, setTitle] = useState(paper.title)
  return (
    <label className="block">
      <span className="sr-only">Title</span>
      <input
        className="w-full border-b-2 border-dashed border-ink/30 bg-transparent font-brush text-3xl outline-none focus:border-ink sm:text-4xl"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value)
          void updatePaper(paper.id, { title: e.target.value.trim() || 'Untitled paper' })
        }}
      />
    </label>
  )
}

function Details({ paper, folders }: { paper: Paper; folders: PaperFolder[] }) {
  const [tags, setTags] = useState(paper.tags.join(', '))
  return (
    <Card title="Details">
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reading status">
          {STATUSES.map((s) => (
            <button key={s.id} className="chip px-3" aria-pressed={paper.status === s.id} onClick={() => void updatePaper(paper.id, { status: s.id })}>
              {s.label}
            </button>
          ))}
        </div>
        <SavedField label="Authors" initial={paper.authors} placeholder="Ada Lovelace, Alan Turing" onSave={(authors) => updatePaper(paper.id, { authors })} />
        <SavedField label="Year" initial={paper.year} placeholder="2024" onSave={(year) => updatePaper(paper.id, { year })} />
        <label className="field">
          <span>Tags, separated by commas</span>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            onBlur={() => {
              const clean = parseTags(tags)
              setTags(clean.join(', '))
              void updatePaper(paper.id, { tags: clean })
            }}
            placeholder="methods, chapter 2"
          />
        </label>
        <label className="field">
          <span>Folder</span>
          <select value={paper.folderId ?? ''} onChange={(e) => void updatePaper(paper.id, { folderId: e.target.value || null })}>
            <option value="">Not in a folder</option>
            {folders
              .filter((f) => !f.parentId)
              .flatMap((f) => [f, ...folders.filter((s) => s.parentId === f.id)])
              .map((f) => (
                <option key={f.id} value={f.id}>
                  {f.parentId ? `  ${folders.find((p) => p.id === f.parentId)?.name} / ${f.name}` : f.name}
                </option>
              ))}
          </select>
        </label>
        <SavedField label="Link (journal page, DOI, arXiv)" initial={paper.url} placeholder="https://doi.org/…" inputMode="url" onSave={(url) => updatePaper(paper.id, { url })} />
        {paper.url && (
          <a className="self-start inline-flex min-h-11 items-center gap-1 text-base underline" href={paper.url} target="_blank" rel="noopener noreferrer">
            Open the link <span className="text-pencil">({new URL(paper.url).hostname})</span>
          </a>
        )}
      </div>
    </Card>
  )
}

/** A text field with its own copy while typing, saved on every change. */
function SavedField({
  label,
  initial,
  placeholder,
  inputMode,
  onSave,
}: {
  label: string
  initial: string
  placeholder?: string
  inputMode?: 'url'
  onSave: (value: string) => Promise<unknown>
}) {
  const [value, setValue] = useState(initial)
  return (
    <label className="field">
      <span>{label}</span>
      <input
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        onChange={(e) => {
          setValue(e.target.value)
          if (!inputMode) void onSave(e.target.value)
        }}
        // Links are checked when you leave the field, so a half-typed one isn't thrown away.
        onBlur={() => inputMode && void onSave(value)}
      />
    </label>
  )
}

function SavedText({
  label,
  initial,
  rows,
  placeholder,
  autoFocus,
  onSave,
}: {
  label: string
  initial: string
  rows: number
  placeholder?: string
  autoFocus?: boolean
  onSave: (value: string) => Promise<unknown>
}) {
  const [value, setValue] = useState(initial)
  const box = useRef<HTMLTextAreaElement>(null)
  // Only when it's on screen: on narrow screens margin notes sit below the PDF, and typing there unseen would be confusing.
  useEffect(() => {
    const el = box.current
    if (!autoFocus || !el) return
    const r = el.getBoundingClientRect()
    if (r.top >= 0 && r.bottom <= window.innerHeight) el.focus({ preventScroll: true })
  }, [autoFocus])
  return (
    <label className="field">
      <span className="sr-only">{label}</span>
      <textarea
        ref={box}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          setValue(e.target.value)
          void onSave(e.target.value)
        }}
      />
    </label>
  )
}

function MarginNote({
  paperId,
  highlight,
  selected,
  focus,
  onShow,
}: {
  paperId: string
  highlight: Highlight
  selected: boolean
  focus: boolean
  onShow: () => void
}) {
  const fill = HIGHLIGHT_COLORS.find((c) => c.id === highlight.color)?.fill
  return (
    <li id={`note-${highlight.id}`} className={`border-l-8 bg-paper p-2 ${selected ? 'outline-2 outline-ink outline-dashed' : ''}`} style={{ borderColor: fill }}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <button className="mr-auto underline" onClick={onShow}>
          Page {highlight.page}
        </button>
        <span className="flex gap-1" role="group" aria-label="Color">
          {HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c.id}
              className="chip size-7 p-0"
              style={{ background: c.fill }}
              aria-pressed={highlight.color === c.id}
              aria-label={c.label}
              onClick={() => void updateHighlight(paperId, highlight.id, { color: c.id })}
            />
          ))}
        </span>
        <Confirm label="Delete" question="Delete this highlight?" onYes={() => deleteHighlight(paperId, highlight.id)} />
      </div>
      <SavedText
        label={`Note for the highlight on page ${highlight.page}`}
        initial={highlight.comment}
        rows={2}
        placeholder="A note in the margin (optional)"
        autoFocus={focus}
        onSave={(comment) => updateHighlight(paperId, highlight.id, { comment })}
      />
    </li>
  )
}

/** Asks once, in place, before something that can't be undone. */
function Confirm({ label, question, onYes }: { label: string; question: string; onYes: () => Promise<unknown> }) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return (
      <button className="btn" onClick={() => setAsking(true)}>
        {label}
      </button>
    )
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-base">{question}</span>
      <button className="btn btn-main" onClick={() => void onYes().catch((error: unknown) => console.error(`${label} failed`, error))}>
        Yes
      </button>
      <button className="btn" onClick={() => setAsking(false)}>
        No
      </button>
    </span>
  )
}
