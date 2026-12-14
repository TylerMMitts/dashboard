import type { ReactNode } from 'react'
import { styleVars, type NoteStyle } from './style'

/** The sheet of paper. Looks come entirely from the style object, through CSS variables. */
export function NotePaper({
  style,
  title,
  ink,
  minHeight,
  children,
}: {
  style: NoteStyle
  title: ReactNode
  /** Handwriting, laid over the whole page. */
  ink?: ReactNode
  minHeight?: number
  children: ReactNode
}) {
  return (
    <div className="note-paper" style={{ ...styleVars(style), minHeight }} data-shadow={style.shadow || undefined}>
      {style.headerBar && <div className="note-header-bar" />}
      <div className="note-title">{title}</div>
      <div className="note-body" data-paper={style.paperStyle}>
        {children}
      </div>
      {ink}
    </div>
  )
}

/** A textarea that grows with its text: an invisible copy of the text behind it sets the height. */
export function GrowingText({
  value,
  onChange,
  label,
  placeholder,
  autoFocus,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder: string
  autoFocus?: boolean
}) {
  return (
    <div className="growing" data-value={value || placeholder}>
      <textarea
        rows={1}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
