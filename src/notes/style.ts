import type { CSSProperties } from 'react'

export type PaperStyle = 'blank' | 'lined' | 'grid' | 'dots' | 'grain'
export type FontId =
  | 'patrick'
  | 'caveat'
  | 'brush'
  | 'serif'
  | 'sans'
  | 'mono'
  | 'arial'
  | 'calibri'
  | 'cambria'
  | 'comic'
  | 'courier'
  | 'garamond'
  | 'georgia'
  | 'times'
  | 'verdana'
export type PageWidth = 'narrow' | 'normal' | 'wide'

/**
 * Everything that can be customized on a note. To add a property: add it here and to DEFAULT_STYLE,
 * use it in styleVars() or NotePaper, add a control in StylePanel, and document it in ARCHITECTURE.md.
 * Old notes pick up the default automatically through completeStyle().
 */
export interface NoteStyle {
  /** All colors are "#rrggbb". */
  paperColor: string
  paperStyle: PaperStyle
  ruleColor: string
  textColor: string
  accentColor: string
  /** Show a bar in the accent color across the top of the page. */
  headerBar: boolean
  font: FontId
  /** Null uses the body font. */
  titleFont: FontId | null
  /** Pixels. */
  fontSize: number
  /** Multiple of the font size. */
  lineHeight: number
  pageWidth: PageWidth
  shadow: boolean
}

export const DEFAULT_STYLE: NoteStyle = {
  paperColor: '#faf8f2',
  paperStyle: 'lined',
  ruleColor: '#c9d3dc',
  textColor: '#2b2926',
  accentColor: '#e0b93b',
  headerBar: false,
  font: 'patrick',
  titleFont: 'brush',
  fontSize: 20,
  lineHeight: 1.6,
  pageWidth: 'normal',
  shadow: true,
}

/**
 * Common fonts come from the device when it has them. Each is followed by a bundled free font with the
 * same letter widths (or a close lookalike), because tablets often lack them.
 */
export const FONTS: Record<FontId, { label: string; css: string; common?: true }> = {
  arial: { label: 'Arial', css: "Arial, 'Arimo', sans-serif", common: true },
  calibri: { label: 'Calibri', css: "Calibri, 'Carlito', sans-serif", common: true },
  cambria: { label: 'Cambria', css: "Cambria, 'Caladea', serif", common: true },
  comic: { label: 'Comic Sans', css: "'Comic Sans MS', 'Comic Neue', cursive", common: true },
  courier: { label: 'Courier New', css: "'Courier New', 'Cousine', monospace", common: true },
  garamond: { label: 'Garamond', css: "Garamond, 'EB Garamond', serif", common: true },
  georgia: { label: 'Georgia', css: "Georgia, 'Gelasio', serif", common: true },
  times: { label: 'Times New Roman', css: "'Times New Roman', 'Tinos', serif", common: true },
  verdana: { label: 'Verdana', css: "Verdana, 'DejaVu Sans', sans-serif", common: true },
  patrick: { label: 'Neat handwriting', css: "'Patrick Hand', cursive" },
  caveat: { label: 'Loose handwriting', css: "'Caveat', cursive" },
  brush: { label: 'Brush pen', css: "'Caveat Brush', cursive" },
  serif: { label: 'Serif', css: "'Lora', Georgia, serif" },
  sans: { label: 'Sans', css: "'Nunito', system-ui, sans-serif" },
  mono: { label: 'Typewriter', css: "'Courier Prime', 'Courier New', monospace" },
}

export const PAPER_STYLES: Record<PaperStyle, string> = {
  lined: 'Lined',
  grid: 'Grid',
  dots: 'Dots',
  grain: 'Grain',
  blank: 'Blank',
}

export const PAGE_WIDTHS: Record<PageWidth, { label: string; css: string }> = {
  narrow: { label: 'Narrow', css: '28rem' },
  normal: { label: 'Normal', css: '40rem' },
  wide: { label: 'Wide', css: '100%' },
}

export const SIZE_RANGE = { min: 14, max: 36 }
export const LINE_HEIGHT_RANGE = { min: 1.2, max: 2.4 }

/** Starting points: they fill in these settings, and everything stays editable afterwards. */
export const PRESETS: { name: string; style: Partial<NoteStyle> }[] = [
  {
    name: 'Classic Lined',
    style: {
      paperColor: '#faf8f2',
      paperStyle: 'lined',
      ruleColor: '#c9d3dc',
      textColor: '#2b2926',
      accentColor: '#e0b93b',
      headerBar: false,
      font: 'patrick',
      titleFont: 'brush',
    },
  },
  {
    name: 'Graph Paper',
    style: {
      paperColor: '#f7faf5',
      paperStyle: 'grid',
      ruleColor: '#c5dbc8',
      textColor: '#26352b',
      accentColor: '#5d9b76',
      headerBar: false,
      font: 'mono',
      titleFont: null,
    },
  },
  {
    name: 'Dot Journal',
    style: {
      paperColor: '#fbf6ee',
      paperStyle: 'dots',
      ruleColor: '#bdb3a4',
      textColor: '#3b2f2a',
      accentColor: '#c9694a',
      headerBar: true,
      font: 'caveat',
      titleFont: null,
    },
  },
  {
    name: 'Sticky Note Yellow',
    style: {
      paperColor: '#f9e58c',
      paperStyle: 'blank',
      ruleColor: '#e2c95f',
      textColor: '#2b2926',
      accentColor: '#e5c53f',
      headerBar: true,
      font: 'patrick',
      titleFont: 'brush',
    },
  },
  {
    name: 'Essay Page',
    style: {
      paperColor: '#fdfcf9',
      paperStyle: 'grain',
      ruleColor: '#d9d4c9',
      textColor: '#23211f',
      accentColor: '#7a2e3a',
      headerBar: false,
      font: 'serif',
      titleFont: null,
    },
  },
  {
    name: 'Night Mode Dark',
    style: {
      paperColor: '#23252b',
      paperStyle: 'blank',
      ruleColor: '#3a3e48',
      textColor: '#ece7db',
      accentColor: '#8fa8d8',
      headerBar: false,
      font: 'sans',
      titleFont: null,
    },
  },
]

/** Fill in anything missing, e.g. properties added to the schema after the note was written. */
export function completeStyle(style: Partial<NoteStyle>): NoteStyle {
  return { ...DEFAULT_STYLE, ...style }
}

/** The CSS variables that `.note-paper` in index.css reads. */
export function styleVars(style: NoteStyle): CSSProperties {
  return {
    '--paper': style.paperColor,
    '--rule': style.ruleColor,
    '--text': style.textColor,
    '--accent': style.accentColor,
    '--font': FONTS[style.font].css,
    '--title-font': FONTS[style.titleFont ?? style.font].css,
    '--size': `${style.fontSize}px`,
    // Whole pixels, so the ruled lines and the text can't drift apart down a long page.
    '--line': `${Math.round(style.fontSize * style.lineHeight)}px`,
  } as CSSProperties
}

/* ---------- Readability ---------- */

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio, from 1 (same color) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** WCAG AA for normal-size text. */
export const MIN_CONTRAST = 4.5

export const isReadable = (style: Pick<NoteStyle, 'paperColor' | 'textColor'>) =>
  contrast(style.paperColor, style.textColor) >= MIN_CONTRAST

/** A text color that is readable on this paper. Black or white always passes, so one is always found. */
export function readableTextOn(paper: string): string {
  return ['#2b2926', '#f4f1ea', '#000000', '#ffffff'].find((c) => contrast(paper, c) >= MIN_CONTRAST)!
}
