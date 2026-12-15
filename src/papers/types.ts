/** A research paper in the Grad School tab. Its PDF, if any, is a separate row in `paperFiles`, so lists never load files. */
export interface Paper {
  id: string
  title: string
  /** As typed: "Ada Lovelace, Alan Turing". */
  authors: string
  /** Free text, since some papers only have "forthcoming" or a range. */
  year: string
  tags: string[]
  status: ReadingStatus
  folderId: string | null
  /** The user's own summary and notes. */
  summary: string
  /** Where the paper lives online, or ''. Only http(s). */
  url: string
  /** About the stored PDF, or null when there's none. */
  file: { name: string; size: number; pages: number | null } | null
  highlights: Highlight[]
  createdAt: number
  updatedAt: number
}

export type ReadingStatus = 'unread' | 'reading' | 'done'

/** A marked box on one page, with an optional margin comment. */
export interface Highlight {
  id: string
  /** 1-based. */
  page: number
  /** Fractions of the page's width and height, 0 to 1, so they fit any zoom. */
  rect: { x: number; y: number; w: number; h: number }
  color: HighlightColor
  comment: string
  createdAt: number
}

export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink'

/** One level of nesting, like Notes' folders. */
export interface PaperFolder {
  id: string
  name: string
  parentId: string | null
  createdAt: number
}

export interface PaperFile {
  paperId: string
  blob: Blob
}
