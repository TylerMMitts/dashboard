import { useState, type FormEvent } from 'react'
import { createFolder, deleteFolder, updateFolder } from './repo'
import { searchNotes, snippet } from './search'
import { completeStyle, FONTS } from './style'
import type { Folder, Note } from './types'

/** Which notes the list shows: a folder id, "all", or "none" for notes outside any folder. */
export type FolderFilter = string

type FolderForm = { kind: 'new'; parentId: string | null } | { kind: 'rename'; folder: Folder }

export function NoteList({
  notes,
  folders,
  filter,
  openId,
  onFilter,
  onNew,
}: {
  notes: Note[]
  folders: Folder[]
  filter: FolderFilter
  openId: string | undefined
  onFilter: (filter: FolderFilter) => void
  onNew: () => void
}) {
  const [query, setQuery] = useState('')
  const [form, setForm] = useState<FolderForm | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const folder = folders.find((f) => f.id === filter)
  const searching = query.trim() !== ''
  // Opening a folder also shows what's in its subfolders. Searching always covers every note.
  const inside = new Set([filter, ...folders.filter((f) => f.parentId === filter).map((f) => f.id)])
  const shown = searching
    ? searchNotes(notes, query)
    : notes.filter((n) => filter === 'all' || (filter === 'none' ? !n.folderId : inside.has(n.folderId ?? '')))

  function pick(next: FolderFilter) {
    setForm(null)
    setConfirmingDelete(false)
    onFilter(next)
  }

  return (
    <div className="grid content-start gap-4">
      <button className="btn btn-main" onClick={onNew}>
        New note{folder ? ` in "${folder.name}"` : ''}
      </button>

      <label className="field">
        <span className="sr-only">Search notes</span>
        <input type="search" placeholder="Search all notes" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>

      {!searching && (
        <div>
          <label className="field">
            Folder
            <select value={filter} onChange={(e) => pick(e.target.value)}>
              <option value="all">All notes</option>
              <option value="none">Not in a folder</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.parentId ? `– ${f.name}` : f.name}
                </option>
              ))}
            </select>
          </label>

          {form ? (
            <FolderNameForm
              key={form.kind}
              form={form}
              onDone={(newId) => {
                setForm(null)
                if (newId) onFilter(newId)
              }}
            />
          ) : confirmingDelete && folder ? (
            <div className="mt-2">
              <p>Delete this folder? Its notes are kept.</p>
              <div className="mt-1 flex gap-2">
                <button
                  className="btn"
                  onClick={() => void deleteFolder(folder.id).then(() => pick(folder.parentId ?? 'all'))}
                >
                  Delete folder
                </button>
                <button className="btn btn-quiet" onClick={() => setConfirmingDelete(false)}>
                  Keep it
                </button>
              </div>
            </div>
          ) : (
            <div className="-ml-3 flex flex-wrap">
              {!folder && (
                <button className="btn btn-quiet" onClick={() => setForm({ kind: 'new', parentId: null })}>
                  New folder
                </button>
              )}
              {folder && (
                <>
                  {!folder.parentId && (
                    <button className="btn btn-quiet" onClick={() => setForm({ kind: 'new', parentId: folder.id })}>
                      New subfolder
                    </button>
                  )}
                  <button className="btn btn-quiet" onClick={() => setForm({ kind: 'rename', folder })}>
                    Rename
                  </button>
                  <button className="btn btn-quiet" onClick={() => setConfirmingDelete(true)}>
                    Delete…
                  </button>
                  {folder.defaultStyle && (
                    <button
                      className="btn btn-quiet"
                      onClick={() => void updateFolder(folder.id, { defaultStyle: null })}
                    >
                      Clear its default style
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {shown.length === 0 && <p className="text-pencil">{searching ? 'No notes match.' : 'No notes here yet.'}</p>}
      <ul className="grid gap-2">
        {shown.map((note) => {
          const style = completeStyle(note.style)
          return (
            <li key={note.id} className="min-w-0">
              <a
                href={`#/notes/${note.id}`}
                className="note-card"
                aria-current={note.id === openId ? 'true' : undefined}
                style={{
                  background: style.paperColor,
                  color: style.textColor,
                  borderLeftColor: style.accentColor,
                  fontFamily: FONTS[style.font].css,
                }}
              >
                <span className="block truncate">{note.title || 'Untitled note'}</span>
                <span className="block truncate text-sm">{snippet(note.body, query) || 'Empty'}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function FolderNameForm({ form, onDone }: { form: FolderForm; onDone: (newFolderId?: string) => void }) {
  const [name, setName] = useState(form.kind === 'rename' ? form.folder.name : '')

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    if (form.kind === 'new') return onDone(await createFolder(name, form.parentId))
    await updateFolder(form.folder.id, { name: name.trim() })
    onDone()
  }

  return (
    <form onSubmit={save} className="mt-2 grid gap-2">
      <label className="field">
        {form.kind === 'rename' ? 'Folder name' : form.parentId ? 'New subfolder name' : 'New folder name'}
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </label>
      <div className="flex gap-2">
        <button className="btn">Save</button>
        <button type="button" className="btn btn-quiet" onClick={() => onDone()}>
          Cancel
        </button>
      </div>
    </form>
  )
}
