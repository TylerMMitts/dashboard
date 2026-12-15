import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db/db'
import {
  addHighlight,
  addPaper,
  allTags,
  createPaperFolder,
  deleteHighlight,
  deletePaper,
  deletePaperFolder,
  inReadingOrder,
  parseTags,
  removePaperFile,
  searchPapers,
  titleFromFileName,
  updateHighlight,
  updatePaper,
} from './repo'

const pdf = (name = 'attention_is-all-you-need.pdf') => new File(['%PDF-1.7\n1 0 obj\n'], name, { type: 'application/pdf' })

beforeEach(async () => {
  await db.delete()
  await db.open()
})

describe('adding papers', () => {
  it('titles a paper from its file name and stores the PDF apart', async () => {
    const id = await addPaper({ folderId: null, file: pdf() })
    expect(await db.papers.get(id)).toMatchObject({ title: 'attention is all you need', status: 'unread', file: { name: 'attention_is-all-you-need.pdf', pages: null } })
    expect((await db.paperFiles.get(id))?.blob.size).toBeGreaterThan(0)
  })

  it('refuses files that are not PDFs, and stores nothing', async () => {
    await expect(addPaper({ folderId: null, file: new File(['hello'], 'notes.pdf') })).rejects.toThrow("doesn't look like a PDF")
    expect(await db.papers.count()).toBe(0)
  })

  it('can be added without a file', async () => {
    const id = await addPaper({ folderId: null, title: ' A paper I heard about ' })
    expect(await db.papers.get(id)).toMatchObject({ title: 'A paper I heard about', file: null })
  })

  it('reads file names into titles', () => {
    expect(titleFromFileName('Smith__2024-final.PDF')).toBe('Smith 2024 final')
    expect(titleFromFileName('.pdf')).toBe('Untitled paper')
  })
})

describe('details', () => {
  it('cleans tags and links', async () => {
    expect(parseTags('ml, Reading group,ML ,  ')).toEqual(['ml', 'Reading group'])
    const id = await addPaper({ folderId: null })
    await updatePaper(id, { tags: ['a', ' A', 'b '], url: 'javascript:alert(1)', status: 'reading' })
    expect(await db.papers.get(id)).toMatchObject({ tags: ['a', 'b'], url: '', status: 'reading' })
    await updatePaper(id, { url: 'arxiv.org/abs/1706.03762' })
    expect((await db.papers.get(id))?.url).toBe('https://arxiv.org/abs/1706.03762')
  })

  it('finds papers by any field, margin notes included, and counts tags', async () => {
    const a = await addPaper({ folderId: null, title: 'Transformers' })
    const b = await addPaper({ folderId: null, title: 'Convolutions' })
    await updatePaper(a, { authors: 'Vaswani', tags: ['NLP', 'attention'] })
    await updatePaper(b, { tags: ['vision', 'nlp'] })
    await addHighlight(b, { page: 2, rect: { x: 0, y: 0, w: 0.5, h: 0.1 }, color: 'green', comment: 'Compare with ResNet' })
    const papers = await db.papers.toArray()
    expect(searchPapers(papers, 'vaswani nlp').map((p) => p.title)).toEqual(['Transformers'])
    expect(searchPapers(papers, 'resnet').map((p) => p.title)).toEqual(['Convolutions'])
    // Spelled as on whichever paper came first, so compare ignoring case.
    expect(allTags(papers).map(({ tag, count }) => [tag.toLowerCase(), count])).toEqual([
      ['attention', 1],
      ['nlp', 2],
      ['vision', 1],
    ])
  })
})

describe('highlights', () => {
  it('are kept inside the page, edited, sorted and deleted', async () => {
    const id = await addPaper({ folderId: null, file: pdf() })
    const late = await addHighlight(id, { page: 3, rect: { x: 0.1, y: 0.2, w: 0.3, h: 0.1 }, color: 'yellow' })
    const early = await addHighlight(id, { page: 1, rect: { x: 0.8, y: 0.95, w: 0.5, h: 0.2 }, color: 'blue' })
    await updateHighlight(id, late, { comment: 'Key result' })
    let paper = (await db.papers.get(id))!
    expect(inReadingOrder(paper.highlights).map((h) => h.id)).toEqual([early, late])
    const fitted = paper.highlights.find((h) => h.id === early)!.rect
    expect(fitted.x + fitted.w).toBeCloseTo(1)
    expect(fitted.y + fitted.h).toBeCloseTo(1)
    await deleteHighlight(id, early)
    paper = (await db.papers.get(id))!
    expect(paper.highlights.map((h) => h.comment)).toEqual(['Key result'])
  })

  it('go with the file when it is removed', async () => {
    const id = await addPaper({ folderId: null, file: pdf() })
    await addHighlight(id, { page: 1, rect: { x: 0, y: 0, w: 1, h: 1 }, color: 'pink' })
    await removePaperFile(id)
    expect(await db.papers.get(id)).toMatchObject({ file: null, highlights: [] })
    expect(await db.paperFiles.get(id)).toBeUndefined()
  })
})

describe('folders and deleting', () => {
  it('deleting a folder moves its papers and subfolders up', async () => {
    const top = await createPaperFolder('Thesis', null)
    const sub = await createPaperFolder('Chapter 2', top)
    const inner = await createPaperFolder('Drafts', sub)
    const paper = await addPaper({ folderId: sub })
    await deletePaperFolder(sub)
    expect((await db.papers.get(paper))?.folderId).toBe(top)
    expect((await db.paperFolders.get(inner))?.parentId).toBeNull()
  })

  it('deleting a paper deletes its file', async () => {
    const id = await addPaper({ folderId: null, file: pdf() })
    await deletePaper(id)
    expect(await db.papers.count()).toBe(0)
    expect(await db.paperFiles.count()).toBe(0)
  })
})
