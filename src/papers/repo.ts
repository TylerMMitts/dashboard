import { safeUrl } from '../app/safeUrl'
import { db } from '../db/db'
import { newId } from '../db/newId'
import type { Highlight, Paper, PaperFolder, ReadingStatus } from './types'

/** Every Grad School write. Views read with the hooks in usePapers.ts. */

export const MAX_FILE_MB = 100
export const STATUSES: { id: ReadingStatus; label: string }[] = [
  { id: 'unread', label: 'Unread' },
  { id: 'reading', label: 'Reading' },
  { id: 'done', label: 'Done' },
]

/** "attention_is-all-you-need.pdf" → "attention is all you need". */
export function titleFromFileName(name: string): string {
  return name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled paper'
}

/** "ml, Reading group,ml ,  " → ["ml", "Reading group"]: trimmed, no blanks, no repeats ignoring case. */
export function parseTags(text: string): string[] {
  const seen = new Set<string>()
  return text
    .split(',')
    .map((t) => t.trim().slice(0, 40))
    .filter((t) => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase()))
}

/** A message for the user if this file can't be stored as a paper's PDF, else null. Checks the file's first bytes. */
export async function checkPdf(file: Blob): Promise<string | null> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `That file is over ${MAX_FILE_MB} MB.`
  const start = new Uint8Array(await file.slice(0, 1024).arrayBuffer())
  const text = String.fromCharCode(...start)
  return text.includes('%PDF-') ? null : "That doesn't look like a PDF."
}

export async function addPaper(fields: { folderId: string | null; file?: File; title?: string }): Promise<string> {
  const { file } = fields
  if (file) {
    const problem = await checkPdf(file)
    if (problem) throw new Error(problem)
  }
  const now = Date.now()
  const paper: Paper = {
    id: newId(),
    title: fields.title?.trim() || (file ? titleFromFileName(file.name) : 'Untitled paper'),
    authors: '',
    year: '',
    tags: [],
    status: 'unread',
    folderId: fields.folderId,
    summary: '',
    url: '',
    file: file ? { name: file.name, size: file.size, pages: null } : null,
    highlights: [],
    createdAt: now,
    updatedAt: now,
  }
  await db.transaction('rw', db.papers, db.paperFiles, async () => {
    await db.papers.add(paper)
    if (file) await db.paperFiles.put({ paperId: paper.id, blob: file })
  })
  return paper.id
}

export type PaperFields = Partial<Pick<Paper, 'title' | 'authors' | 'year' | 'tags' | 'status' | 'folderId' | 'summary' | 'url'>>

export async function updatePaper(id: string, change: PaperFields): Promise<void> {
  await db.papers.update(id, {
    ...change,
    ...(change.title !== undefined && { title: change.title.slice(0, 300) }),
    ...(change.url !== undefined && { url: safeUrl(change.url) }),
    ...(change.tags !== undefined && { tags: parseTags(change.tags.join(',')) }),
    updatedAt: Date.now(),
  })
}

/** Puts a PDF on a paper, replacing any it had. Highlights belong to the old file, so they go too. */
export async function setPaperFile(id: string, file: File): Promise<void> {
  const problem = await checkPdf(file)
  if (problem) throw new Error(problem)
  await db.transaction('rw', db.papers, db.paperFiles, async () => {
    await db.paperFiles.put({ paperId: id, blob: file })
    await db.papers.update(id, { file: { name: file.name, size: file.size, pages: null }, highlights: [], updatedAt: Date.now() })
  })
}

export async function removePaperFile(id: string): Promise<void> {
  await db.transaction('rw', db.papers, db.paperFiles, async () => {
    await db.paperFiles.delete(id)
    await db.papers.update(id, { file: null, highlights: [], updatedAt: Date.now() })
  })
}

/** Remembers the page count once the viewer has read the file. */
export async function notePageCount(id: string, pages: number): Promise<void> {
  await db.papers.where('id').equals(id).modify((p) => {
    if (p.file) p.file.pages = pages
  })
}

export async function deletePaper(id: string): Promise<void> {
  await db.transaction('rw', db.papers, db.paperFiles, async () => {
    await db.papers.delete(id)
    await db.paperFiles.delete(id)
  })
}

// ---------- Highlights ----------

const clamp = (n: number) => Math.min(1, Math.max(0, n))

export async function addHighlight(paperId: string, fields: Pick<Highlight, 'page' | 'rect' | 'color'> & { comment?: string }): Promise<string> {
  const { x, y, w, h } = fields.rect
  const rect = { x: clamp(x), y: clamp(y), w: clamp(Math.min(w, 1 - clamp(x))), h: clamp(Math.min(h, 1 - clamp(y))) }
  const highlight: Highlight = { id: newId(), page: fields.page, rect, color: fields.color, comment: fields.comment ?? '', createdAt: Date.now() }
  await db.papers.where('id').equals(paperId).modify((p) => {
    p.highlights.push(highlight)
    p.updatedAt = Date.now()
  })
  return highlight.id
}

export async function updateHighlight(paperId: string, highlightId: string, change: Partial<Pick<Highlight, 'comment' | 'color'>>): Promise<void> {
  await db.papers.where('id').equals(paperId).modify((p) => {
    const h = p.highlights.find((x) => x.id === highlightId)
    if (h) Object.assign(h, change)
    p.updatedAt = Date.now()
  })
}

export async function deleteHighlight(paperId: string, highlightId: string): Promise<void> {
  await db.papers.where('id').equals(paperId).modify((p) => {
    p.highlights = p.highlights.filter((h) => h.id !== highlightId)
    p.updatedAt = Date.now()
  })
}

/** Margin notes in reading order: by page, then top to bottom. */
export const inReadingOrder = (highlights: Highlight[]) =>
  [...highlights].sort((a, b) => a.page - b.page || a.rect.y - b.rect.y || a.rect.x - b.rect.x)

// ---------- Folders ----------

export async function createPaperFolder(name: string, parentId: string | null): Promise<string> {
  const folder: PaperFolder = { id: newId(), name: name.trim().slice(0, 120), parentId, createdAt: Date.now() }
  await db.paperFolders.add(folder)
  return folder.id
}

export async function renamePaperFolder(id: string, name: string): Promise<void> {
  await db.paperFolders.update(id, { name: name.trim().slice(0, 120) })
}

/** Never deletes papers: they, and any subfolders, move up to where this folder was. */
export async function deletePaperFolder(id: string): Promise<void> {
  await db.transaction('rw', db.paperFolders, db.papers, async () => {
    const folder = await db.paperFolders.get(id)
    if (!folder) return
    await db.papers.where('folderId').equals(id).modify({ folderId: folder.parentId })
    await db.paperFolders.filter((f) => f.parentId === id).modify({ parentId: null })
    await db.paperFolders.delete(id)
  })
}

// ---------- Finding ----------

/** Papers whose title, authors, year, tags, summary or margin notes contain every word typed. */
export function searchPapers(papers: Paper[], query: string): Paper[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return papers.filter((p) => {
    const text = [p.title, p.authors, p.year, p.tags.join(' '), p.summary, ...p.highlights.map((h) => h.comment)].join('\n').toLowerCase()
    return words.every((w) => text.includes(w))
  })
}

/** Every tag in use, sorted, with how many papers have it. */
export function allTags(papers: Paper[]): { tag: string; count: number }[] {
  const counts = new Map<string, { tag: string; count: number }>()
  for (const p of papers)
    for (const tag of p.tags) {
      const key = tag.toLowerCase()
      const entry = counts.get(key) ?? { tag, count: 0 }
      entry.count++
      counts.set(key, entry)
    }
  return [...counts.values()].sort((a, b) => a.tag.localeCompare(b.tag))
}

export const hasTag = (paper: Paper, tag: string) => paper.tags.some((t) => t.toLowerCase() === tag.toLowerCase())
