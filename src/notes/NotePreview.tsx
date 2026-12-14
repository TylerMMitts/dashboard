import { InkStrokes } from './InkLayer'
import { NotePaper } from './NotePaper'
import { completeStyle } from './style'
import type { Note } from './types'
import { useInk } from './useNotes'

/** Must match the width of `.note-thumb` in index.css. */
const THUMB_WIDTH = 160
/** Layout width for typed notes: narrow enough that the text is still readable when shrunk. */
const TYPED_WIDTH = 380

/** A miniature of the real page: same paper, fonts and handwriting, scaled down. Links to the note. */
export function NotePreview({ note, caption }: { note: Note; caption: string }) {
  const ink = useInk(note.id)
  const width = ink ? ink.width : TYPED_WIDTH
  const title = note.title || 'Untitled note'

  return (
    <a href={`#/notes/${note.id}`} className="note-thumb-link" aria-label={`${title}, ${caption}`}>
      <div className="note-thumb" aria-hidden="true">
        <div style={{ width, transform: `scale(${THUMB_WIDTH / width})`, transformOrigin: '0 0' }}>
          <NotePaper
            style={{ ...completeStyle(note.style), shadow: false }}
            title={note.title || (note.body || ink ? ' ' : 'Untitled note')}
            ink={
              ink && (
                <div className="ink-layer">
                  <svg>
                    <InkStrokes strokes={ink.strokes} />
                  </svg>
                </div>
              )
            }
          >
            {/* Only the top of the page is visible, so there's no need to lay out a long note. */}
            <div className="whitespace-pre-wrap [overflow-wrap:anywhere]">{note.body.slice(0, 1200)}</div>
          </NotePaper>
        </div>
      </div>
      <span className="mt-2 block truncate">{title}</span>
      <span className="block truncate text-sm text-pencil">{caption}</span>
    </a>
  )
}
