import type { NoteStyle } from './style'

export interface Note {
  id: string
  title: string
  body: string
  /** Null means it isn't in a folder. */
  folderId: string | null
  /** The note's own copy. Read it through completeStyle(), since older notes may lack newer properties. */
  style: Partial<NoteStyle>
  createdAt: number
  updatedAt: number
}

export interface Folder {
  id: string
  name: string
  /** Null for a top-level folder. Only one level of nesting, so a parent never has a parent. */
  parentId: string | null
  /** Style for new notes created here, or null to inherit. */
  defaultStyle: NoteStyle | null
  createdAt: number
}

/** App-wide settings as key/value rows. */
export interface Setting {
  key: 'defaultNoteStyle'
  value: NoteStyle
}
