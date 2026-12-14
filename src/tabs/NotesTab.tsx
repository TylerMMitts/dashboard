// Latin only: the app's fonts are for writing, and every extra alphabet adds files to the build.
import '@fontsource/arimo/latin-400.css'
import '@fontsource/caladea/latin-400.css'
import '@fontsource/carlito/latin-400.css'
import '@fontsource/caveat/400.css'
import '@fontsource/comic-neue/latin-400.css'
import '@fontsource/courier-prime/400.css'
import '@fontsource/cousine/latin-400.css'
import '@fontsource/eb-garamond/latin-400.css'
import '@fontsource/gelasio/latin-400.css'
import '@fontsource/lora/400.css'
import '@fontsource/nunito/400.css'
import '@fontsource/tinos/latin-400.css'
import { useHashPath } from '../app/useHashTab'
import { NoteEditor } from '../notes/NoteEditor'
import { folderLink, NotesBrowser } from '../notes/NotesBrowser'
import { createNote } from '../notes/repo'
import type { Folder, Note } from '../notes/types'
import { useFolders, useInk, useNotes } from '../notes/useNotes'

const go = (hash: string) => {
  window.location.hash = hash
}

/** "#/notes" is the top level, "#/notes/folder/<id>" a folder, "#/notes/<id>" an open note. */
export function NotesTab() {
  const notes = useNotes()
  const folders = useFolders()
  const path = useHashPath()

  if (!notes || !folders) return null

  const folderId = path.startsWith('folder/') ? path.slice('folder/'.length) : null
  const note = notes.find((n) => n.id === path)
  if (note) return <OpenNote key={note.id} note={note} folders={folders} />

  const folder = folders.find((f) => f.id === folderId)
  return (
    <>
      {path && !folder && <p className="mb-4 text-pencil">That page doesn't exist anymore. Here are your notes.</p>}
      {/* Keyed so a half-typed search or folder name doesn't follow you into another folder. */}
      <NotesBrowser
        key={folder?.id ?? 'top'}
        notes={notes}
        folders={folders}
        folder={folder}
        onNew={() => void createNote(folder?.id ?? null).then((id) => go(`#/notes/${id}`))}
      />
    </>
  )
}

/** Waits for the handwriting, because the editor copies everything once when it opens. */
function OpenNote({ note, folders }: { note: Note; folders: Folder[] }) {
  const ink = useInk(note.id)
  if (ink === undefined) return null
  return (
    <NoteEditor note={note} initialInk={ink} folders={folders} onClose={() => go(folderLink(note.folderId))} />
  )
}
