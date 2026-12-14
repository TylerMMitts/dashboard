import { useState } from 'react'
import { SketchCard } from '../ui/SketchCard'
import { MAX_NAME } from './logic/catalog'
import { nameHero } from './logic/hero'
import { play } from './save'
import { MiloFigure } from './scene/art'

/** The very first screen of the game. */
export function NameHero() {
  const [name, setName] = useState('')
  return (
    <div className="mx-auto max-w-md">
      <SketchCard title="Who's the new shopkeeper?">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void play((s) => nameHero(s, name))
          }}
        >
          <svg viewBox="-40 -64 80 72" className="scene milo-idle mx-auto h-44" aria-hidden="true">
            <MiloFigure carrying={[0, 2]} />
          </svg>
          <p className="my-3">Someone has just inherited an old paper shop. What's their name?</p>
          <label className="field">
            <span>Name</span>
            <input value={name} maxLength={MAX_NAME} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="btn btn-main mt-4 w-full" disabled={name.trim() === ''}>
            Open the door
          </button>
          <p className="mt-2 text-base text-pencil">You can change it later under Decorate, Outside.</p>
        </form>
      </SketchCard>
    </div>
  )
}
