import { useEffect, useState } from 'react'
import { newId } from '../db/newId'
import { SketchCard } from '../ui/SketchCard'
import { COINS_PER_NOTE, DESTINATIONS, PLANES_PER_NOTE, UPGRADES } from './logic/catalog'
import { buy, canBuy, collect, deliveriesOpen, foldPlanes, recycle, sendPlane } from './logic/rules'
import type { GameSave } from './logic/types'
import { play } from './save'

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** Everything the player does with notes once they're in the shop. */
export function Panel({ save }: { save: GameSave }) {
  return (
    <div className="grid content-start gap-5 sm:grid-cols-2 lg:grid-cols-1">
      <Stockpile save={save} />
      <Deliveries save={save} />
      <Store save={save} />
    </div>
  )
}

function Stockpile({ save }: { save: GameSave }) {
  const none = save.stockpile === 0
  return (
    <SketchCard title="Stockpile">
      <p className="mb-3">
        {none ? 'No notes to spend yet.' : `${count(save.stockpile, 'note')} ready to use.`}
      </p>
      <div className="grid gap-3">
        <div>
          <p>
            Recycle <span className="text-pencil">1 note → {COINS_PER_NOTE} coins</span>
          </p>
          <div className="mt-1 flex gap-2">
            <button className="btn" disabled={none} onClick={() => void play((s) => recycle(s, 1))}>
              Recycle 1
            </button>
            <button className="btn" disabled={none} onClick={() => void play((s) => recycle(s, s.stockpile))}>
              Recycle all
            </button>
          </div>
        </div>
        <div>
          <p>
            Fold planes <span className="text-pencil">1 note → {PLANES_PER_NOTE} planes</span>
          </p>
          <div className="mt-1 flex gap-2">
            <button className="btn" disabled={none} onClick={() => void play((s) => foldPlanes(s, 1))}>
              Fold 1 note
            </button>
            <button className="btn" disabled={none} onClick={() => void play((s) => foldPlanes(s, s.stockpile))}>
              Fold all
            </button>
          </div>
        </div>
      </div>
    </SketchCard>
  )
}

function Deliveries({ save }: { save: GameSave }) {
  const [now, setNow] = useState(() => Date.now())
  const flying = save.deliveries.length > 0
  useEffect(() => {
    if (!flying) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [flying])

  if (!deliveriesOpen(save)) {
    return (
      <SketchCard title="Deliveries">
        <p className="text-pencil">Hang up an OPEN sign and customers will start asking for paper planes.</p>
      </SketchCard>
    )
  }

  const back = save.deliveries.filter((d) => d.returnsAt <= now).length
  return (
    <SketchCard title="Deliveries">
      <p className="mb-2">{save.planes === 0 ? 'No planes ready. Fold some first.' : `${count(save.planes, 'plane')} ready.`}</p>
      <ul className="divide-y divide-ink/15">
        {DESTINATIONS.map((place) => (
          <li key={place.id} className="flex items-center gap-3 py-1.5">
            <span className="flex-1">
              {place.name}
              <span className="block text-base text-pencil">
                {place.minutes} min, pays {place.coins} coins and {place.reputation} reputation
              </span>
            </span>
            <button
              className="btn"
              disabled={save.planes === 0}
              aria-label={`Send a plane to ${place.name.toLowerCase()}`}
              onClick={() => {
                setNow(Date.now())
                void play((s) => sendPlane(s, place.id, newId(), Date.now()))
              }}
            >
              Send
            </button>
          </li>
        ))}
      </ul>
      {flying && (
        <ul className="mt-3 border-t-2 border-ink pt-2">
          {save.deliveries.map((d) => (
            <li key={d.id} className="flex justify-between gap-3">
              <span>{DESTINATIONS.find((place) => place.id === d.destination)?.name}</span>
              <span className="text-pencil">{d.returnsAt <= now ? 'Delivered!' : timeLeft(d.returnsAt - now)}</span>
            </li>
          ))}
        </ul>
      )}
      {back > 0 && (
        <button className="btn btn-main mt-3 w-full" onClick={() => void play((s) => collect(s, Date.now()))}>
          Collect {count(back, 'payment')}
        </button>
      )}
    </SketchCard>
  )
}

function timeLeft(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function Store({ save }: { save: GameSave }) {
  const forSale = UPGRADES.filter(
    (u) => !save.upgrades.includes(u.id) && (!u.needs || save.upgrades.includes(u.needs)),
  )
  return (
    <SketchCard title="Build">
      {forSale.length === 0 && <p className="text-pencil">You've built everything there is so far.</p>}
      <ul className="divide-y divide-ink/15">
        {forSale.map((upgrade) => (
          <li key={upgrade.id} className="flex items-center gap-3 py-2">
            <span className="flex-1">
              {upgrade.name}
              <span className="block text-base text-pencil">{upgrade.blurb}</span>
              <span className="block text-base">
                {count(upgrade.coins, 'coin')}
                {upgrade.notes > 0 && ` and ${count(upgrade.notes, 'note')}`}
              </span>
            </span>
            <button
              className="btn"
              disabled={!canBuy(save, upgrade.id)}
              aria-label={`Buy ${upgrade.name}`}
              onClick={() => void play((s) => buy(s, upgrade.id))}
            >
              Buy
            </button>
          </li>
        ))}
      </ul>
    </SketchCard>
  )
}
