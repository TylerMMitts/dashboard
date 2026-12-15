import { useHashPath } from '../app/useHashTab'
import { PaperBrowser } from '../papers/PaperBrowser'
import { PaperPage } from '../papers/PaperPage'
import { usePaperFolders, usePapers } from '../papers/usePapers'

/** "#/grad" is the top level, "#/grad/folder/<id>" a folder, "#/grad/<id>" an open paper. */
export function GradTab() {
  const papers = usePapers()
  const folders = usePaperFolders()
  const path = useHashPath()

  if (!papers || !folders) return null

  const paper = papers.find((p) => p.id === path)
  if (paper) return <PaperPage key={paper.id} paper={paper} folders={folders} />

  const folderId = path.startsWith('folder/') ? path.slice('folder/'.length) : null
  const folder = folders.find((f) => f.id === folderId)
  return (
    <>
      {path && !folder && <p className="mb-4 text-pencil">That page doesn't exist anymore. Here are your papers.</p>}
      <PaperBrowser key={folder?.id ?? 'top'} papers={papers} folders={folders} folder={folder} />
    </>
  )
}
