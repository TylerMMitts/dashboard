import { SketchCard } from '../ui/SketchCard'
import { COINS_PER_NOTE, UPGRADES } from './logic/catalog'
import { buy, canBuy, recycle } from './logic/rules'
import { nextGate } from './logic/story'
import type { GameSave } from './logic/types'
import { Deliveries } from './Deliveries'
import { Factory } from './Factory'
import { Planes } from './PlaneCards'
import { play } from './save'
import { Staff } from './Staff'
import { Museum } from './Museum'
import { endsOn, EVENT_ITEMS, eventOn } from './logic/events'
import { itemInfo } from './logic/items'
import { useWorkday } from './staffClock'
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
      <Staff save={save} />
      <Factory save={save} />
      <Store save={save} />
      <Season save={save} />
      <Museum save={save} />
    </div>
  )
}

/** A seasonal event, while it's on. */
function Season({ save }: { save: GameSave }) {
  const event = eventOn(useWorkday())
  if (!event) return null
  const items = EVENT_ITEMS[event.id].map((kind) => `a ${itemInfo(kind).name.toLowerCase()}`)
  return (
    <SketchCard title={event.name}>
      <p>{event.about}</p>
      <p className="mt-1 text-base text-pencil">
        Until {endsOn(event)}: {new Intl.ListFormat('en').format(items)}{' '}
        {save.upgrades.includes('open-sign') ? 'in the Decorate catalog' : 'to decorate with, once the shop is open'}. They come back next year.
      </p>
    </SketchCard>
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
