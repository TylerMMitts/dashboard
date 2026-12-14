import { useCallback, useEffect, useRef, useState } from 'react'
import { GrowingText, NotePaper } from './NotePaper'
import { deleteNote, updateNote } from './repo'
import { completeStyle } from './style'
import { StylePanel } from './StylePanel'
import type { Folder, Note } from './types'

type Draft = Pick<Note, 'title' | 'body' | 'style'>

const SAVE_DELAY_MS = 400

/**
 * One open note. Render it with `key={note.id}`: it copies the note into local state when it mounts,
 * shows edits at once, and saves them shortly after typing stops and whenever it might be closed.
 */
export function NoteEditor({
  note,
  folders,
  styling,
  onStylingChange,
  onClose,
}: {
  note: Note
  folders: Folder[]
  styling: boolean
  onStylingChange: (styling: boolean) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState<Draft>(note)
  const [saveFailed, setSaveFailed] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const unsaved = useRef<Partial<Draft>>({})
  const timer = useRef<number | undefined>(undefined)
  const style = completeStyle(draft.style)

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

  function edit(change: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...change }))
    unsaved.current = { ...unsaved.current, ...change }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS)
  }

  return (
    <>
      {styling && (
        <StylePanel
          style={style}
          folder={folders.find((folder) => folder.id === note.folderId)}
          onChange={(next) => edit({ style: next })}
          onClose={() => onStylingChange(false)}
        />
      )}

      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button className="btn md:hidden" onClick={onClose}>
            ← Notes
          </button>
          <button className="btn" aria-expanded={styling} onClick={() => onStylingChange(!styling)}>
            Style
          </button>
          <label className="field min-w-32 flex-1 sm:max-w-60">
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

        {saveFailed && (
          <p role="alert" className="mb-3 bg-sticky px-3 py-1">
            Your last changes aren't saved. Keep this page open and copy your text somewhere safe.
          </p>
        )}

        <NotePaper
          style={style}
          title={
            <GrowingText
              label="Title"
              placeholder="Untitled note"
              value={draft.title}
              autoFocus={!note.title && !note.body}
              onChange={(title) => edit({ title: title.replace(/\n/g, ' ') })}
            />
          }
        >
          <GrowingText
            label="Note"
            placeholder="Start writing…"
            value={draft.body}
            onChange={(body) => edit({ body })}
          />
        </NotePaper>
      </div>
    </>
  )
}
