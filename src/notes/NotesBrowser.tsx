import { useState, type FormEvent } from 'react'
import { NotePreview } from './NotePreview'
import { createFolder, deleteFolder, updateFolder } from './repo'
import { searchNotes, snippet } from './search'
import { completeStyle } from './style'
import type { Folder, Note } from './types'

type Asking = 'new-folder' | 'rename' | 'delete' | null

export const folderLink = (id: string | null) => (id ? `#/notes/folder/${id}` : '#/notes')

const shortDate = (time: number) =>
  new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

/** One folder (or the top level) at a time: its folders, then its notes as little pages. */
export function NotesBrowser({
  notes,
  folders,
  folder,
  onNew,
}: {
  notes: Note[]
  folders: Folder[]
  /** Undefined at the top level. */
  folder: Folder | undefined
  onNew: () => void
}) {
  const [query, setQuery] = useState('')
  const [asking, setAsking] = useState<Asking>(null)

  const searching = query.trim() !== ''
  const here = folder?.id ?? null
  const parent = folders.find((f) => f.id === folder?.parentId)
  const subfolders = folders.filter((f) => f.parentId === here)
  const shown = searching ? searchNotes(notes, query) : notes.filter((n) => n.folderId === here)

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <nav className="mr-auto min-w-0" aria-label="Folder path">
          {folder && (
            <p className="flex flex-wrap items-center gap-x-2">
              <a className="crumb" href={folderLink(null)}>
                Notes
              </a>
              {parent && (
                <>
                  <span aria-hidden="true">/</span>
                  <a className="crumb" href={folderLink(parent.id)}>
                    {parent.name}
                  </a>
                </>
              )}
              <span aria-hidden="true">/</span>
            </p>
          )}
          <h1 className="text-4xl [overflow-wrap:anywhere]">{folder?.name ?? 'Notes'}</h1>
        </nav>
        <label className="field w-full sm:w-56">
          <span className="sr-only">Search all notes</span>
          <input
            type="search"
            placeholder="Search all notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {/* Only one level of nesting, so there are no folders inside subfolders. */}
        {!folder?.parentId && (
          <button className="btn" onClick={() => setAsking('new-folder')}>
            New folder
          </button>
        )}
        <button className="btn btn-main" onClick={onNew}>
          New note
        </button>
      </div>

      {asking === 'new-folder' && (
        <FolderNameForm
          label="New folder name"
          initial=""
          onCancel={() => setAsking(null)}
          onSave={(name) => void createFolder(name, here).then(() => setAsking(null))}
        />
      )}

      {folder && asking === 'rename' && (
        <FolderNameForm
          label="Folder name"
          initial={folder.name}
          onCancel={() => setAsking(null)}
          onSave={(name) => void updateFolder(folder.id, { name }).then(() => setAsking(null))}
        />
      )}

      {folder && asking === 'delete' && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <p>Delete this folder? Its notes are kept and move up a level.</p>
          <button
            className="btn"
            onClick={() =>
              void deleteFolder(folder.id).then(() => {
                window.location.hash = folderLink(folder.parentId)
              })
            }
          >
            Delete folder
          </button>
          <button className="btn btn-quiet" onClick={() => setAsking(null)}>
            Keep it
          </button>
        </div>
      )}

      {folder && !asking && !searching && (
        <div className="-mt-4 mb-4 -ml-3 flex flex-wrap">
          <button className="btn btn-quiet" onClick={() => setAsking('rename')}>
            Rename
          </button>
          <button className="btn btn-quiet" onClick={() => setAsking('delete')}>
            Delete…
          </button>
          {folder.defaultStyle && (
            <button className="btn btn-quiet" onClick={() => void updateFolder(folder.id, { defaultStyle: null })}>
              Clear its default style
            </button>
          )}
        </div>
      )}

      {!searching && subfolders.length > 0 && (
        <ul className="mb-8 flex flex-wrap gap-4">
          {subfolders.map((f) => {
            const inside = new Set([f.id, ...folders.filter((s) => s.parentId === f.id).map((s) => s.id)])
            const count = notes.filter((n) => n.folderId && inside.has(n.folderId)).length
            return (
              <li key={f.id}>
                <a href={folderLink(f.id)} className="folder-card">
                  <FolderIcon paper={completeStyle(f.defaultStyle ?? {}).paperColor} empty={count === 0} />
                  <span className="block truncate">{f.name}</span>
                  <span className="block text-sm text-pencil">{count === 1 ? '1 note' : `${count} notes`}</span>
                </a>
              </li>
            )
          })}
        </ul>
      )}

      {shown.length === 0 && (
        <p className="text-pencil">
          {searching ? 'No notes match.' : folder ? 'No notes in this folder yet.' : 'No loose notes here.'}
        </p>
      )}
      <ul className="note-grid">
        {shown.map((note) => (
          <li key={note.id}>
            <NotePreview
              note={note}
              caption={(searching && snippet(note.body, query, 40)) || shortDate(note.updatedAt)}
            />
          </li>
        ))}
      </ul>
    </>
  )
}

/** A drawn folder. Papers peek out when it holds notes, in the color its new notes will have. */
export function FolderIcon({ paper, empty }: { paper: string; empty: boolean }) {
  return (
    <svg
      viewBox="0 0 120 88"
      className="w-full"
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M7 80 6 15c0-4 2-6 6-6l27-1c3 0 5 1 7 4l5 7 56-1c5 0 7 2 7 7l-1 54z" fill="#e9dcb8" />
      {!empty && <path d="M19 66l-2-39 84-3 3 42zM28 36l58-2" fill={paper} strokeWidth="1.8" />}
      <path d="M7 80l9-40c1-4 3-5 7-5l87-2c4 0 6 2 5 6l-9 40z" fill="#f3e9cc" />
    </svg>
  )
}

export function FolderNameForm({
  label,
  initial,
  onSave,
  onCancel,
}: {
  label: string
  initial: string
  onSave: (name: string) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(initial)

  function save(event: FormEvent) {
    event.preventDefault()
    if (name.trim()) onSave(name.trim())
  }

  return (
    <form onSubmit={save} className="mb-5 flex flex-wrap items-end gap-2">
      <label className="field w-full max-w-72">
        {label}
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </label>
      <button className="btn">Save</button>
      <button type="button" className="btn btn-quiet" onClick={onCancel}>
        Cancel
      </button>
    </form>
  )
}
