import { useState, type ReactNode } from 'react'
import { setAppDefaultStyle, updateFolder } from './repo'
import {
  completeStyle,
  DEFAULT_STYLE,
  FONTS,
  isReadable,
  LINE_HEIGHT_RANGE,
  PAGE_WIDTHS,
  PAPER_STYLES,
  PRESETS,
  readableTextOn,
  SIZE_RANGE,
  type FontId,
  type NoteStyle,
  type PageWidth,
  type PaperStyle,
} from './style'
import type { Folder } from './types'

/** Every appearance setting for one note. Changes apply to the note at once. */
export function StylePanel({
  style,
  folder,
  onChange,
  onClose,
}: {
  style: NoteStyle
  folder: Folder | undefined
  onChange: (style: NoteStyle) => void
  onClose: () => void
}) {
  const [saved, setSaved] = useState<string | null>(null)
  const set = (change: Partial<NoteStyle>) => {
    setSaved(null)
    onChange({ ...style, ...change })
  }
  const saveDefault = (write: Promise<void>, message: string) =>
    write.then(
      () => setSaved(message),
      () => setSaved("Couldn't save that. Try again."),
    )

  return (
    <section className="style-panel" aria-label="Note style">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-2xl">Style</h2>
        <button className="btn" onClick={onClose}>
          Done
        </button>
      </div>

      {!isReadable(style) && (
        <div role="alert" className="mb-3 bg-sticky p-3">
          <p className="mb-2">This writing is hard to read on this paper.</p>
          <button className="btn" onClick={() => set({ textColor: readableTextOn(style.paperColor) })}>
            Fix the color
          </button>
        </div>
      )}

      <div className="grid gap-4">
        <Group label="Start from">
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((preset) => {
              const look = completeStyle(preset.style)
              return (
                <button
                  key={preset.name}
                  className="preset"
                  style={{
                    background: look.paperColor,
                    color: look.textColor,
                    fontFamily: FONTS[look.font].css,
                    borderTopColor: look.accentColor,
                  }}
                  onClick={() => set(preset.style)}
                >
                  {preset.name}
                </button>
              )
            })}
          </div>
        </Group>

        <Group label="Paper">
          <Choices
            label="Paper"
            options={Object.entries(PAPER_STYLES) as [PaperStyle, string][]}
            value={style.paperStyle}
            onChange={(paperStyle) => set({ paperStyle })}
          />
        </Group>

        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
          <ColorField label="Paper" value={style.paperColor} onChange={(paperColor) => set({ paperColor })} />
          <ColorField label="Writing" value={style.textColor} onChange={(textColor) => set({ textColor })} />
          <ColorField label="Accent" value={style.accentColor} onChange={(accentColor) => set({ accentColor })} />
          <ColorField label="Lines" value={style.ruleColor} onChange={(ruleColor) => set({ ruleColor })} />
        </div>

        <label className="field">
          Font
          <select value={style.font} onChange={(e) => set({ font: e.target.value as FontId })}>
            <FontOptions />
          </select>
        </label>
        <label className="field">
          Title font
          <select
            value={style.titleFont ?? ''}
            onChange={(e) => set({ titleFont: (e.target.value || null) as FontId | null })}
          >
            <option value="">Same as the text</option>
            <FontOptions />
          </select>
        </label>

        <label>
          Size: {style.fontSize}
          <input
            type="range"
            {...SIZE_RANGE}
            value={style.fontSize}
            onChange={(e) => set({ fontSize: Number(e.target.value) })}
          />
        </label>
        <label>
          Line spacing: {style.lineHeight.toFixed(1)}
          <input
            type="range"
            {...LINE_HEIGHT_RANGE}
            step={0.1}
            value={style.lineHeight}
            onChange={(e) => set({ lineHeight: Number(e.target.value) })}
          />
        </label>

        <Group label="Page width">
          <Choices
            label="Page width"
            options={Object.entries(PAGE_WIDTHS).map(([id, w]) => [id as PageWidth, w.label])}
            value={style.pageWidth}
            onChange={(pageWidth) => set({ pageWidth })}
          />
        </Group>

        <div>
          <Toggle label="Accent bar on top" on={style.headerBar} onChange={(headerBar) => set({ headerBar })} />
          <Toggle label="Page shadow" on={style.shadow} onChange={(shadow) => set({ shadow })} />
        </div>

        <Group label="Use this style for new notes">
          <div className="flex flex-wrap gap-2">
            {folder && (
              <button
                className="btn"
                onClick={() =>
                  void saveDefault(
                    updateFolder(folder.id, { defaultStyle: style }),
                    `New notes in "${folder.name}" will look like this.`,
                  )
                }
              >
                In "{folder.name}"
              </button>
            )}
            <button
              className="btn"
              onClick={() => void saveDefault(setAppDefaultStyle(style), 'New notes will look like this.')}
            >
              Everywhere
            </button>
          </div>
          <p role="status" className="mt-1 text-base text-pencil">
            {saved ?? 'Notes you already have keep their own look.'}
          </p>
        </Group>

        <button className="btn btn-quiet justify-self-start" onClick={() => set(DEFAULT_STYLE)}>
          Reset this note's style
        </button>
      </div>
    </section>
  )
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1">{label}</p>
      {children}
    </div>
  )
}

function Choices<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: [T, string][]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map(([id, text]) => (
        <button key={id} className="chip px-3" aria-pressed={id === value} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  )
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2">
      <input type="color" className="swatch" value={value} onChange={(e) => onChange(e.target.value)} />
      {label}
    </label>
  )
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input type="checkbox" className="check" checked={on} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

function FontOptions() {
  return Object.entries(FONTS).map(([id, font]) => (
    <option key={id} value={id}>
      {font.label}
    </option>
  ))
}
