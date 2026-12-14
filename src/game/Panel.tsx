import { useState } from 'react'
import { SketchCard } from '../ui/SketchCard'
import { COINS_PER_NOTE, PAINT_NAMES, PAINTS, PET_SHOP, UPGRADES } from './logic/catalog'
import { buy, buyPetItem, canBuy, paintShop, recycle } from './logic/rules'
import { nextGate } from './logic/story'
import type { GameSave } from './logic/types'
import { Deliveries, Planes } from './PlaneCards'
import { play } from './save'
import { PetDrawing } from './scene/pets'
import { NextMilestone } from './StoryCards'
import { count, priceText } from './text'

/** Everything the player does with notes once they're in the shop. */
export function Panel({ save }: { save: GameSave }) {
  return (
    <div className="grid content-start items-start gap-5 sm:grid-cols-2 lg:grid-cols-1">
      <NextMilestone save={save} />
      <Stockpile save={save} />
      <Deliveries save={save} />
      <Planes save={save} />
      <Store save={save} />
      <PetShop save={save} />
      {save.paint && <Paint paint={save.paint} />}
    </div>
  )
}

function Stockpile({ save }: { save: GameSave }) {
  const none = save.stockpile === 0
  return (
    <SketchCard title="Stockpile">
      <p className="mb-2">{none ? 'No notes to spend yet.' : `${count(save.stockpile, 'note')} ready to use.`}</p>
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
    </SketchCard>
  )
}

function Store({ save }: { save: GameSave }) {
  const gate = nextGate(save)
  const forSale = UPGRADES.filter(
    // The next milestone has its own card.
    (u) => u.id !== gate && !save.upgrades.includes(u.id) && (!u.needs || save.upgrades.includes(u.needs)),
  )
  if (!save.upgrades.includes('open-sign')) return null
  return (
    <SketchCard title="Build">
      {forSale.length === 0 && <p className="text-pencil">Nothing more to build right now.</p>}
      <ul className="divide-y divide-ink/15">
        {forSale.map((upgrade) => (
          <li key={upgrade.id} className="flex items-center gap-3 py-2">
            <span className="flex-1">
              {upgrade.name}
              <span className="block text-base text-pencil">{upgrade.blurb}</span>
              <span className="block text-base">{priceText(upgrade)}</span>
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

function PetShop({ save }: { save: GameSave }) {
  const [tab, setTab] = useState<'pets' | 'things'>('pets')
  if (!save.upgrades.includes('open-sign')) return null
  return (
    <SketchCard title="Pet shop">
      <div className="mb-1 flex gap-2" role="group" aria-label="Show">
        <button className="chip px-3" aria-pressed={tab === 'pets'} onClick={() => setTab('pets')}>
          Pets
        </button>
        <button className="chip px-3" aria-pressed={tab === 'things'} onClick={() => setTab('things')}>
          Things for pets
        </button>
      </div>
      <ul className="divide-y divide-ink/15">
        {PET_SHOP.filter((item) => item.isPet === (tab === 'pets')).map((item) => {
          const owned = save.petItems.includes(item.id)
          return (
            <li key={item.id} className="flex items-center gap-3 py-2">
              <svg viewBox="-22 -42 44 46" className="scene w-11 shrink-0" aria-hidden="true">
                <PetDrawing id={item.id} />
              </svg>
              <span className="flex-1">
                {item.name}
                <span className="block text-base text-pencil">{item.blurb}</span>
                {!owned && <span className="block text-base">{count(item.coins, 'coin')}</span>}
              </span>
              {owned ? (
                <span className="text-base text-pencil">Yours</span>
              ) : (
                <button
                  className="btn"
                  disabled={save.coins < item.coins}
                  aria-label={`Buy ${item.name}`}
                  onClick={() => void play((s) => buyPetItem(s, item.id))}
                >
                  Buy
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </SketchCard>
  )
}

function Paint({ paint }: { paint: NonNullable<GameSave['paint']> }) {
  return (
    <SketchCard title="Paint">
      {(['walls', 'roof'] as const).map((part) => (
        <div key={part} className="mb-2">
          <p>{part === 'walls' ? 'Walls' : 'Roof'}</p>
          <div className="flex flex-wrap gap-1" role="group" aria-label={`${part} color`}>
            {PAINTS[part].map((color, i) => (
              <button
                key={color}
                className="paint-swatch"
                style={{ background: color }}
                aria-label={PAINT_NAMES[part][i]}
                aria-pressed={paint[part] === i}
                onClick={() => void play((s) => paintShop(s, part, i))}
              />
            ))}
          </div>
        </div>
      ))}
      <p className="text-base text-pencil">Repainting is free.</p>
    </SketchCard>
  )
}
