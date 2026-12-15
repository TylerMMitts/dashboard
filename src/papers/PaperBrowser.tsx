import { useRef, useState, type DragEvent } from 'react'
import { FolderIcon, FolderNameForm } from '../notes/NotesBrowser'
import { addPaper, allTags, createPaperFolder, deletePaperFolder, hasTag, renamePaperFolder, searchPapers, STATUSES, updatePaper } from './repo'
import type { Paper, PaperFolder, ReadingStatus } from './types'

export const paperFolderLink = (id: string | null) => (id ? `#/grad/folder/${id}` : '#/grad')
export const paperLink = (id: string) => `#/grad/${id}`

type Asking = 'new-folder' | 'rename' | 'delete' | null

/** One folder (or the top level) at a time: its folders, then its papers as a list. Search looks through every paper. */
export function PaperBrowser({ papers, folders, folder }: { papers: Paper[]; folders: PaperFolder[]; folder: PaperFolder | undefined }) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<ReadingStatus | 'all'>('all')
  const [tag, setTag] = useState<string | null>(null)
  const [asking, setAsking] = useState<Asking>(null)
  const [problem, setProblem] = useState('')
  const [dragging, setDragging] = useState(false)
  const picker = useRef<HTMLInputElement>(null)

  const searching = query.trim() !== ''
  const here = folder?.id ?? null
  const parent = folders.find((f) => f.id === folder?.parentId)
  const subfolders = folders.filter((f) => f.parentId === here)
  const inView = searching ? searchPapers(papers, query) : papers.filter((p) => p.folderId === here)
  const tags = allTags(inView)
  const shown = inView.filter((p) => (status === 'all' || p.status === status) && (!tag || hasTag(p, tag)))

  async function add(files: File[]) {
    const pdfs = files.filter((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
    const problems: string[] = []
    const added: string[] = []
    const skipped = files.filter((f) => !pdfs.includes(f)).map((f) => f.name)
    if (skipped.length) problems.push(`Skipped ${skipped.join(', ')}: only PDFs can be added.`)
    for (const file of pdfs) {
      try {
        added.push(await addPaper({ folderId: here, file }))
      } catch (error) {
        problems.push(`${file.name}: ${error instanceof Error ? error.message : "couldn't be saved."}`)
      }
    }
    setProblem(problems.join(' '))
    // A single new paper opens, ready for its details.
    if (added.length === 1 && problems.length === 0) window.location.hash = paperLink(added[0]!)
  }

  const dropProps = {
    onDragOver(event: DragEvent) {
      if (!event.dataTransfer.types.includes('Files')) return
      event.preventDefault()
      setDragging(true)
    },
    onDragLeave(event: DragEvent) {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
    },
    onDrop(event: DragEvent) {
      if (!event.dataTransfer.files.length) return
      event.preventDefault()
      setDragging(false)
      void add([...event.dataTransfer.files])
    },
  }

  return (
    <div {...dropProps} className={dragging ? 'drop-hover' : ''}>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <nav className="mr-auto min-w-0" aria-label="Folder path">
          {folder && (
            <p className="flex flex-wrap items-center gap-x-2">
              <a className="crumb" href={paperFolderLink(null)}>
                Grad School
              </a>
              {parent && (
                <>
                  <span aria-hidden="true">/</span>
                  <a className="crumb" href={paperFolderLink(parent.id)}>
                    {parent.name}
                  </a>
                </>
              )}
              <span aria-hidden="true">/</span>
            </p>
          )}
          <h1 className="text-4xl [overflow-wrap:anywhere]">{folder?.name ?? 'Grad School'}</h1>
        </nav>
        <label className="field w-full sm:w-56">
          <span className="sr-only">Search all papers</span>
          <input type="search" placeholder="Search all papers" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {!folder?.parentId && (
          <button className="btn" onClick={() => setAsking('new-folder')}>
            New folder
          </button>
        )}
        <button className="btn" onClick={() => void addPaper({ folderId: here }).then((id) => (window.location.hash = paperLink(id)))}>
          Paper without a PDF
        </button>
        <button className="btn btn-main" onClick={() => picker.current?.click()}>
          Add PDFs
        </button>
        <input
          ref={picker}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(e) => {
            void add([...(e.target.files ?? [])])
            e.target.value = ''
          }}
        />
      </div>

      {problem && (
        <p role="alert" className="mb-4 bg-sticky px-3 py-1">
          {problem}
        </p>
      )}

      {asking === 'new-folder' && (
        <FolderNameForm label="New folder name" initial="" onCancel={() => setAsking(null)} onSave={(name) => void createPaperFolder(name, here).then(() => setAsking(null))} />
      )}
      {folder && asking === 'rename' && (
        <FolderNameForm label="Folder name" initial={folder.name} onCancel={() => setAsking(null)} onSave={(name) => void renamePaperFolder(folder.id, name).then(() => setAsking(null))} />
      )}
      {folder && asking === 'delete' && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <p>Delete this folder? Its papers are kept and move up a level.</p>
          <button className="btn" onClick={() => void deletePaperFolder(folder.id).then(() => (window.location.hash = paperFolderLink(folder.parentId)))}>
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
        </div>
      )}

      {!searching && subfolders.length > 0 && (
        <ul className="mb-8 flex flex-wrap gap-4">
          {subfolders.map((f) => {
            const inside = new Set([f.id, ...folders.filter((s) => s.parentId === f.id).map((s) => s.id)])
            const count = papers.filter((p) => p.folderId && inside.has(p.folderId)).length
            return (
              <li key={f.id}>
                <a href={paperFolderLink(f.id)} className="folder-card">
                  <FolderIcon paper="#faf8f2" empty={count === 0} />
                  <span className="block truncate">{f.name}</span>
                  <span className="block text-sm text-pencil">{count === 1 ? '1 paper' : `${count} papers`}</span>
                </a>
              </li>
            )
          })}
        </ul>
      )}

      {inView.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Show">
          {[{ id: 'all' as const, label: 'All' }, ...STATUSES].map((s) => (
            <button key={s.id} className="chip px-3" aria-pressed={status === s.id} onClick={() => setStatus(s.id)}>
              {s.label}
              {s.id !== 'all' && <span className="ml-1.5 text-pencil">{inView.filter((p) => p.status === s.id).length}</span>}
            </button>
          ))}
          {tags.length > 0 && <span className="mx-1 text-pencil">·</span>}
          {tags.map(({ tag: t }) => (
            <button key={t} className="chip px-3" aria-pressed={tag?.toLowerCase() === t.toLowerCase()} onClick={() => setTag(tag?.toLowerCase() === t.toLowerCase() ? null : t)}>
              #{t}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 && (
        <p className="text-pencil">
          {searching
            ? 'No papers match.'
            : inView.length > 0
              ? 'No papers match these filters.'
              : `No papers ${folder ? 'in this folder' : 'here'} yet. Add PDFs with the button, or drop them on this page.`}
        </p>
      )}
      <ul className="sketch divide-y divide-ink/15 bg-sheet px-4" hidden={shown.length === 0}>
        {shown.map((paper) => (
          <PaperRow key={paper.id} paper={paper} folders={folders} showFolder={searching} />
        ))}
      </ul>
    </div>
  )
}

function PaperRow({ paper, folders, showFolder }: { paper: Paper; folders: PaperFolder[]; showFolder: boolean }) {
  const byline = [paper.authors, paper.year].filter(Boolean).join(', ')
  const folder = folders.find((f) => f.id === paper.folderId)
  const notes = paper.highlights.length
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
      <a href={paperLink(paper.id)} className="min-w-0 flex-1 basis-64">
        <span className="block text-xl leading-tight [overflow-wrap:anywhere]">{paper.title}</span>
        <span className="block text-base text-pencil">
          {byline || 'No authors yet'}
          {showFolder && folder && ` · in ${folder.name}`}
          {paper.file ? (paper.file.pages ? ` · ${paper.file.pages} pages` : ' · PDF') : ' · no PDF'}
          {notes > 0 && ` · ${notes} ${notes === 1 ? 'highlight' : 'highlights'}`}
        </span>
        {paper.tags.length > 0 && (
          <span className="mt-1 flex flex-wrap gap-1">
            {paper.tags.map((t) => (
              <span key={t} className="bg-sticky/60 px-1.5 text-sm">
                #{t}
              </span>
            ))}
          </span>
        )}
      </a>
      <label className="field">
        <span className="sr-only">Reading status of {paper.title}</span>
        <select value={paper.status} onChange={(e) => void updatePaper(paper.id, { status: e.target.value as ReadingStatus })}>
          {STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
    </li>
  )
}
