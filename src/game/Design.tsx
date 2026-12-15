import { useState, type ReactNode } from 'react'
import { newId } from '../db/newId'
import { SketchCard } from '../ui/SketchCard'
import { NameField, Swatches } from './Controls'
import { MAX_NAME } from './logic/catalog'
import { nameHero } from './logic/hero'
import {
  buyItem,
  canPaint,
  chooseStyle,
  colorItem,
  FLOORS,
  GROUP_NAMES,
  ITEM_KINDS,
  itemInfo,
  MAX_SHOP_NAME,
  nameShop,
  ownsStyle,
  packItem,
  paintShop,
  soldOut,
  turnItem,
  unpackItem,
  WALLPAPERS,
  whyNot,
  type FloorId,
  type ItemGroup,
  type ItemKind,
  type Paintable,
  type WallpaperId,
} from './logic/items'
import type { GameSave, Item } from './logic/types'
import { shopRect } from './logic/world'
import { endsOn, EVENT_ITEMS, eventOn } from './logic/events'
import { useWorkday } from './staffClock'
import { play } from './save'
import { DesignScene, ZOOMS, type Camera } from './scene/DesignScene'
import { toScreen } from './scene/iso'
import { ItemIcon } from './scene/items'
import { StyleSample } from './scene/patterns'
import { count } from './text'

type Aisle = ItemGroup | 'inside' | 'outside'
const AISLES: [Aisle, string][] = [
  ...(Object.entries(GROUP_NAMES) as [ItemGroup, string][]),
  ['inside', 'Walls and floor'],
  ['outside', 'Outside'],
]


/** Replaces the game screen while the player arranges the shop. */
export function Design({ save, onDone }: { save: GameSave; onDone: () => void }) {
  const today = useWorkday()
  const [camera, setCamera] = useState<Camera>(() => {
    const shop = shopRect(save.upgrades)
    const [x, y] = toScreen((shop.x0 + shop.x1 - 1) / 2, (shop.y0 + shop.y1 - 1) / 2)
    return { x, y: y - 20, zoom: ZOOMS[1]! }
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const selected = save.items.find((i) => i.id === selectedId)
  // Pinching can leave the zoom between steps, so the buttons go to the next step either way.
  const zoomOut = ZOOMS.filter((z) => z < camera.zoom - 0.01).at(-1)
  const zoomIn = ZOOMS.find((z) => z > camera.zoom + 0.01)

  /** Choose an item, and look at it if it's out of view. */
  function choose(item: Item) {
    setSelectedId(item.id)
    if (!item.at) return setMessage(`There's no free spot for the ${itemInfo(item.kind).name.toLowerCase()}, so it's packed away.`)
    setMessage(null)
    if (item.at.on !== 'floor') return
    const [x, y] = toScreen(item.at.x, item.at.y)
    if (Math.abs(x - camera.x) > 240 / camera.zoom || Math.abs(y - camera.y) > 150 / camera.zoom) setCamera({ ...camera, x, y })
  }

  /** Runs a rule on the save, and on the copy here to know the result straight away. */
  function act(rule: (save: GameSave) => GameSave, id: string) {
    const item = rule(save).items.find((i) => i.id === id)
    void play(rule)
    if (item) choose(item)
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="lg:sticky lg:top-4">
        <div className="sketch h-[min(52dvh,32rem)] bg-sheet">
          <div className="scene-clip">
            <DesignScene
              save={save}
              camera={camera}
              onCamera={setCamera}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onMessage={setMessage}
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button className="btn btn-main" onClick={onDone}>
            Done
          </button>
          <button className="btn px-4" aria-label="Zoom out" disabled={zoomOut === undefined} onClick={() => zoomOut && setCamera({ ...camera, zoom: zoomOut })}>
            −
          </button>
          <button className="btn px-4" aria-label="Zoom in" disabled={zoomIn === undefined} onClick={() => zoomIn && setCamera({ ...camera, zoom: zoomIn })}>
            +
          </button>
          <p className="min-w-48 flex-1" role="status">
            {message ?? (selected ? 'Drag it, or tap where it should go.' : 'Tap something to change it. Drag the ground to look around, pinch to zoom.')}
          </p>
        </div>
        {selected && (
          <SelectedItem
            save={save}
            item={selected}
            onMessage={setMessage}
            onClose={() => setSelectedId(null)}
            onUnpack={() => act((s) => unpackItem(s, selected.id), selected.id)}
          />
        )}
      </div>
      <Shelves
        save={save}
        today={today}
        onBuy={(kind) => {
          const id = newId()
          act((s) => buyItem(s, kind, id, today), id)
        }}
        onChoose={(item) => act((s) => unpackItem(s, item.id), item.id)}
      />
    </div>
  )
}

function SelectedItem({
  save,
  item,
  onMessage,
  onClose,
  onUnpack,
}: {
  save: GameSave
  item: Item
  onMessage: (message: string | null) => void
  onClose: () => void
  onUnpack: () => void
}) {
  const { name, group } = itemInfo(item.kind)
  return (
    <div className="mt-4">
      <SketchCard title={name}>
        <Swatches label={`${name} color`} value={item.color} onPick={(color) => void play((s) => colorItem(s, item.id, color))} />
        <div className="mt-3 flex flex-wrap gap-2">
          {group !== 'walls' && item.at && (
            <button
              className="btn"
              onClick={() => {
                onMessage(whyNot(save, { ...item, turned: !item.turned }, item.at!))
                void play((s) => turnItem(s, item.id))
              }}
            >
              Turn
            </button>
          )}
          {item.at ? (
            <button className="btn" onClick={() => void play((s) => packItem(s, item.id))}>
              Pack away
            </button>
          ) : (
            <button className="btn" onClick={onUnpack}>
              Put it out
            </button>
          )}
          <button className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </SketchCard>
    </div>
  )
}

/** The shop for everything that can be placed, painted or papered. */
function Shelves({ save, today, onBuy, onChoose }: { save: GameSave; today: string; onBuy: (kind: ItemKind) => void; onChoose: (item: Item) => void }) {
  const [aisle, setAisle] = useState<Aisle>('furniture')
  const event = eventOn(today)
  // The seasonal aisle is there only during an event, and sells only that event's things.
  const aisles = AISLES.filter(([id]) => id !== 'event' || event).map(([id, name]): [Aisle, string] => [id, id === 'event' && event ? event.name : name])
  const kinds = aisle === 'event' ? (event ? EVENT_ITEMS[event.id] : []) : ITEM_KINDS.filter((kind) => itemInfo(kind).group === aisle)
  const packed = save.items.filter((i) => !i.at)
  return (
    <div className="grid content-start gap-5">
      {packed.length > 0 && (
        <SketchCard title="Packed away">
          <ul className="flex flex-wrap gap-2">
            {packed.map((item) => (
              <li key={item.id}>
                <button className="chip px-2" aria-label={`Put out the ${itemInfo(item.kind).name.toLowerCase()}`} onClick={() => onChoose(item)}>
                  <ItemIcon kind={item.kind} color={item.color} />
                </button>
              </li>
            ))}
          </ul>
        </SketchCard>
      )}
      <SketchCard title="Catalog">
        <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label="Show">
          {aisles.map(([id, name]) => (
            <button key={id} className="chip px-3" aria-pressed={aisle === id} onClick={() => setAisle(id)}>
              {name}
            </button>
          ))}
        </div>
        {aisle === 'inside' ? (
          <Inside save={save} />
        ) : aisle === 'outside' ? (
          <Outside save={save} />
        ) : (
          <ul className="divide-y divide-ink/15">
            {aisle === 'event' && event && (
              <li className="py-2 text-base text-pencil">
                {event.about} On sale until {endsOn(event)}, and back next year.
              </li>
            )}
            {kinds.map((kind) => {
              const { name, coins, color } = itemInfo(kind)
              const owned = save.items.filter((i) => i.kind === kind).length
              return (
                <li key={kind} className="flex items-center gap-3 py-2">
                  <ItemIcon kind={kind} color={color} />
                  <span className="flex-1">
                    {name}
                    <span className="block text-base text-pencil">
                      {count(coins, 'coin')}
                      {owned > 0 && `, you have ${owned}`}
                    </span>
                  </span>
                  {soldOut(save, kind) ? (
                    <span className="text-base text-pencil">Yours</span>
                  ) : (
                    <button className="btn" disabled={save.coins < coins} aria-label={`Buy ${name}`} onClick={() => onBuy(kind)}>
                      Buy
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </SketchCard>
    </div>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-4">
    <h3 className="mb-1 text-xl">{title}</h3>
    {children}
  </section>
)

function Styles({ save, options, current, color }: {
  save: GameSave
  options: { id: WallpaperId | FloorId; name: string; coins: number }[]
  current: WallpaperId | FloorId
  color: string
}) {
  return (
    <div className="mb-2 grid grid-cols-2 gap-2">
      {options.map(({ id, name, coins }) => {
        const owned = ownsStyle(save, id)
        return (
          <button
            key={id}
            className="chip flex items-center gap-2 px-2 text-left"
            aria-pressed={current === id}
            disabled={!owned && save.coins < coins}
            onClick={() => void play((s) => chooseStyle(s, id))}
          >
            <StyleSample id={id} color={color} />
            <span className="text-base leading-tight">
              {name}
              {!owned && <span className="block">{count(coins, 'coin')}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

const PaintPart = ({ part, value }: { part: Paintable; value: string }) => (
  <Swatches label={`${part} color`} value={value} onPick={(color) => void play((s) => paintShop(s, part, color))} />
)

function Inside({ save }: { save: GameSave }) {
  const { wallpaper, floor } = save.look
  return (
    <>
      <Section title="Wallpaper">
        <Styles save={save} options={WALLPAPERS} current={wallpaper.style} color={wallpaper.color} />
        <PaintPart part="wallpaper" value={wallpaper.color} />
      </Section>
      <Section title="Floor">
        <Styles save={save} options={FLOORS} current={floor.style} color={floor.color} />
        <PaintPart part="floor" value={floor.color} />
      </Section>
      <p className="text-base text-pencil">You pay for a pattern once. Colors are free.</p>
    </>
  )
}

function Outside({ save }: { save: GameSave }) {
  const { look } = save
  return (
    <>
      <Section title="Names">
        <NameField key={`hero ${save.heroName}`} label="Shopkeeper" value={save.heroName} max={MAX_NAME} onSave={(name) => void play((s) => nameHero(s, name))} />
        <NameField key={look.name} label="Shop, for the sign on the roof" value={look.name} max={MAX_SHOP_NAME} optional onSave={(name) => void play((s) => nameShop(s, name))} />
      </Section>
      {canPaint(save, 'walls') ? (
        <>
          <Section title="Walls"><PaintPart part="walls" value={look.walls} /></Section>
          <Section title="Roof"><PaintPart part="roof" value={look.roof} /></Section>
          <Section title="Door"><PaintPart part="door" value={look.door} /></Section>
          {save.upgrades.includes('awning') && (
            <Section title="Awning"><PaintPart part="awning" value={look.awning} /></Section>
          )}
          <p className="text-base text-pencil">Repainting is free. Press Done to see it with the roof on.</p>
        </>
      ) : (
        <p className="text-pencil">Painting the outside needs the Paint Shop.</p>
      )}
    </>
  )
}
