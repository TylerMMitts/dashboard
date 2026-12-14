import { FONTS } from './style'

/** The options for any font <select>, grouped so familiar fonts come first. */
export function FontOptions() {
  const fonts = Object.entries(FONTS)
  return (
    <>
      <optgroup label="Common fonts">
        {fonts.filter(([, f]) => f.common).map(([id, f]) => (
          <option key={id} value={id}>
            {f.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="Notebook fonts">
        {fonts.filter(([, f]) => !f.common).map(([id, f]) => (
          <option key={id} value={id}>
            {f.label}
          </option>
        ))}
      </optgroup>
    </>
  )
}
