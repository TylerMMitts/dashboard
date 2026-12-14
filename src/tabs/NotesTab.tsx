import '@fontsource/caveat/400.css'
import '@fontsource/courier-prime/400.css'
import '@fontsource/lora/400.css'
import '@fontsource/nunito/400.css'
import { useState } from 'react'
import { useHashParam } from '../app/useHashTab'
import { NoteEditor } from '../notes/NoteEditor'
import { NoteList, type FolderFilter } from '../notes/NoteList'
import { createNote } from '../notes/repo'
import { useFolders, useNotes } from '../notes/useNotes'

/** Module-level so the folder stays selected while other tabs are open. */
let lastFilter: FolderFilter = 'all'

const openNote = (id: string | null) => {
  window.location.hash = id ? `#/notes/${id}` : '#/notes'
}

export function NotesTab() {
  const notes = useNotes()
  const folders = useFolders()
  const openId = useHashParam()
  const [filter, setFilter] = useState(lastFilter)
  const [styling, setStyling] = useState(false)

  if (!notes || !folders) return null

  const note = notes.find((n) => n.id === openId)
  const isFolder = folders.some((f) => f.id === filter)

  function changeFilter(next: FolderFilter) {
    lastFilter = next
    setFilter(next)
  }

  return (
    <>
      <h1 className={`mb-4 text-4xl ${note ? 'max-md:hidden' : ''}`}>Notes</h1>
      <div className="grid items-start gap-6 md:grid-cols-[16rem_minmax(0,1fr)] lg:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Hidden rather than removed, so a search survives opening a note or its Style panel. */}
        <div className={note ? (styling ? 'hidden' : 'max-md:hidden') : ''}>
          <NoteList
            notes={notes}
            folders={folders}
            filter={filter}
            openId={note?.id}
            onFilter={changeFilter}
            onNew={() => void createNote(isFolder ? filter : null).then(openNote)}
          />
        </div>
        {note ? (
          <NoteEditor
            key={note.id}
            note={note}
            folders={folders}
            styling={styling}
            onStylingChange={setStyling}
            onClose={() => openNote(null)}
          />
        ) : (
          <p className="pt-2 text-pencil max-md:hidden">
            {openId ? "That note doesn't exist anymore." : 'Pick a note, or start a new one.'}
          </p>
        )}
      </div>
    </>
  )
}
