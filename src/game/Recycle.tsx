import { useState } from 'react'
import { COINS_PER_NOTE } from './logic/catalog'
import { recycle } from './logic/rules'
import type { GameSave } from './logic/types'
import { play } from './save'
import { count } from './text'

/** What pops up over the recycling bin: pick how many notes to turn into coins. */
export function RecyclePicker({ save, hero }: { save: GameSave; hero: string }) {
  // Kept as typed, so the field can be empty while someone types a new number.
  const [typed, setTyped] = useState('1')
  const [done, setDone] = useState<string | null>(null)
  const most = save.stockpile
  const amount = Number(typed)
  const valid = typed.trim() !== '' && Number.isInteger(amount) && amount >= 1 && amount <= most

  function choose(n: number) {
    setDone(null)
    setTyped(String(Math.min(most, Math.max(1, n))))
  }

  function recycleNow() {
    if (!valid) return
    const n = amount
    void play((s) => recycle(s, n)).then((changed) => {
      if (!changed) return setDone("Couldn't recycle that many: the shop has fewer notes now.")
      setDone(`Recycled ${count(n, 'note')} for ${n * COINS_PER_NOTE} coins.`)
      setTyped('1')
    })
  }

  return (
    <div className="grid gap-2">
      <h3 className="pr-9 font-brush text-2xl leading-tight">Recycling bin</h3>
      {most === 0 ? (
        <p className="text-base">
          No notes in the shop to recycle. Finish a task, then send {hero} to bring its note in.
        </p>
      ) : (
        <>
          {done ? (
            <p className="bg-sticky px-2 py-0.5 text-base" role="status">
              {done}
            </p>
          ) : (
            <p className="text-base text-pencil">
              1 note → {COINS_PER_NOTE} coins. The shop has {count(most, 'note')}.
            </p>
          )}
          <div className="flex items-center gap-1.5">
            <button className="btn px-3" aria-label="One fewer" disabled={!valid || amount <= 1} onClick={() => choose(amount - 1)}>
              ▼
            </button>
            <label className="field w-20">
              <span className="sr-only">Notes to recycle</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={most}
                className="text-center"
                value={typed}
                onChange={(e) => {
                  setDone(null)
                  setTyped(e.target.value)
                }}
                onKeyDown={(e) => e.key === 'Enter' && recycleNow()}
              />
            </label>
            <button className="btn px-3" aria-label="One more" disabled={valid && amount >= most} onClick={() => choose(valid ? amount + 1 : 1)}>
              ▲
            </button>
            <button className="btn px-3" onClick={() => choose(most)}>
              All
            </button>
          </div>
          {!valid && <p className="text-base" role="alert">Pick a number from 1 to {most}.</p>}
          <button className="btn btn-main w-full" disabled={!valid} onClick={recycleNow}>
            {valid ? `Recycle ${count(amount, 'note')} for ${amount * COINS_PER_NOTE} coins` : 'Recycle'}
          </button>
        </>
      )}
      {done && most === 0 && (
        <p className="bg-sticky px-2 py-0.5 text-base" role="status">
          {done}
        </p>
      )}
    </div>
  )
}
