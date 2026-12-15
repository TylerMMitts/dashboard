import { useState } from 'react'
import { SketchCard } from '../ui/SketchCard'
import { NameField, Swatches } from './Controls'
import { MAX_NAME, NOTES_PER_PLANE, PART_IDS, PARTS, PLANE_MARKS, type PartId } from './logic/catalog'
import {
  ability,
  canUpgradePart,
  customizePlane,
  deliveriesOpen,
  isFlying,
  partPrice,
  setReserved,
  spaces,
  upgradePart,
} from './logic/planes'
import type { GameSave, Plane } from './logic/types'
import { Stations } from './Factory'
import { hasStations } from './logic/factory'
import { play } from './save'
import { PlaneDrawing, PlaneShadow } from './scene/PlaneDrawing'
import { count, priceText } from './text'

/** How many planes and spaces, and where planes are folded, sent and upgraded. All of that happens in the game window. */
export function Planes({ save }: { save: GameSave }) {
  if (!deliveriesOpen(save)) return null
  const total = spaces(save)
  const full = save.planes.length >= total
  return (
    <SketchCard title="Planes">
      <p>
        {save.planes.length} of {total} spaces used.
        {full && <span className="text-pencil"> A hangar makes room for more.</span>}
      </p>
      <ul className="mt-1 list-disc pl-5 text-base text-pencil">
        <li>Fold one at the folding table in the shop ({NOTES_PER_PLANE} notes).</li>
        <li>Tap a parked plane to send it, or to keep it in reserve for big orders.</li>
        <li>
          {save.upgrades.includes('plane-workshop')
            ? 'Upgrade and paint planes at the workbench inside the Plane Workshop.'
            : 'A Plane Workshop lets you upgrade and paint them.'}
        </li>
      </ul>
    </SketchCard>
  )
}

/** What pops up over the workshop's workbench: pick a plane, then upgrade its parts or change its look. */
export function WorkshopPicker({ save }: { save: GameSave }) {
  const [chosenId, setChosenId] = useState<string | null>(null)
  const [tab, setTab] = useState<'upgrades' | 'look' | 'stations'>('upgrades')
  const plane = save.planes.find((p) => p.id === chosenId) ?? save.planes.find((p) => !isFlying(save, p)) ?? save.planes[0]
  if (!plane && tab !== 'stations') {
    return (
      <div className="grid gap-2">
        <p className="text-base">No planes yet. Fold one at the folding table in the shop.</p>
        {hasStations(save) && <Stations save={save} />}
      </div>
    )
  }
  if (!plane) return <Stations save={save} />
  const flying = isFlying(save, plane)

  return (
    <div className="grid gap-2">
      {save.planes.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Plane">
          {save.planes.map((p) => (
            <button key={p.id} className="chip px-3" aria-pressed={p.id === plane.id} onClick={() => setChosenId(p.id)}>
              {p.name}
              {isFlying(save, p) && <span className="text-pencil"> (flying)</span>}
            </button>
          ))}
        </div>
      )}
      <PlanePicture plane={plane} className="mx-auto w-full max-w-32" />
      <p className="text-base text-pencil">
        {plane.name}: {count(ability(plane, 'capacity'), 'parcel')}, {ability(plane, 'lift')} kg, {ability(plane, 'range')} km.
      </p>
      <div className="flex gap-2" role="group" aria-label="Show">
        <button className="chip px-3" aria-pressed={tab === 'upgrades'} onClick={() => setTab('upgrades')}>
          Upgrades
        </button>
        <button className="chip px-3" aria-pressed={tab === 'look'} onClick={() => setTab('look')}>
          Look
        </button>
        {hasStations(save) && (
          <button className="chip px-3" aria-pressed={tab === 'stations'} onClick={() => setTab('stations')}>
            Stations
          </button>
        )}
      </div>
      {tab === 'stations' ? (
        <Stations save={save} />
      ) : tab === 'look' ? (
        <Look plane={plane} />
      ) : (
        <>
          {flying && <p className="text-base">{plane.name} can be upgraded once it's back.</p>}
          <ul className="divide-y divide-ink/15">
            {PART_IDS.map((part) => (
              <Track key={part} save={save} plane={plane} part={part} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/** "Keep in reserve for big orders", for a plane's delivery window. */
export function ReserveSwitch({ plane }: { plane: Plane }) {
  return (
    <label className="flex min-h-11 items-center gap-2 text-base">
      <input
        type="checkbox"
        className="check"
        checked={plane.reserved}
        onChange={(e) => {
          const reserved = e.target.checked
          void play((s) => setReserved(s, plane.id, reserved))
        }}
      />
      Keep in reserve for big orders
    </label>
  )
}

function PlanePicture({ plane, className }: { plane: Plane; className: string }) {
  // Steps back for bigger planes, so small ones aren't a speck.
  const reach = 44 + 5 * Math.max(...Object.values(plane.parts))
  return (
    <svg viewBox={`${-reach} ${-reach * 0.95} ${reach * 2} ${reach * 1.5}`} className={`scene shrink-0 ${className}`} aria-hidden="true">
      <PlaneShadow />
      <PlaneDrawing plane={plane} />
    </svg>
  )
}

/** One upgrade track: what's fitted now, what comes next, and its price. */
function Track({ save, plane, part }: { save: GameSave; plane: Plane; part: PartId }) {
  const { name, about, levels, fitted, describe } = PARTS[part]
  const level = plane.parts[part]
  const price = partPrice(plane, part)
  return (
    <li className="py-2">
      <div className="flex items-baseline justify-between gap-2">
        <span>{name}</span>
        <span className="text-base text-pencil">
          Level {level} of {levels.length - 1}
        </span>
      </div>
      <p className="text-base text-pencil">{about}</p>
      <div className="flex items-center gap-2">
        <p className="flex-1 text-base leading-snug">
          {fitted[level]}: {describe(levels[level]!)}
          {price && (
            <span className="block">
              Next, {fitted[level + 1]!.toLowerCase()}: {describe(levels[level + 1]!)}
              <span className="block text-pencil">{priceText(price)}</span>
            </span>
          )}
        </p>
        {price ? (
          <button
            className="btn"
            disabled={!canUpgradePart(save, plane, part)}
            aria-label={`Upgrade ${plane.name}'s ${name.toLowerCase()}`}
            onClick={() => void play((s) => upgradePart(s, plane.id, part))}
          >
            Upgrade
          </button>
        ) : (
          <span className="text-base text-pencil">Best</span>
        )}
      </div>
    </li>
  )
}

function Look({ plane }: { plane: Plane }) {
  const change = (edit: Parameters<typeof customizePlane>[2]) => void play((s) => customizePlane(s, plane.id, edit))
  return (
    <div className="grid gap-3">
      <NameField key={plane.name} label="Name" value={plane.name} max={MAX_NAME} onSave={(name) => change({ name })} />
      <div>
        <p>Body</p>
        <Swatches label="Body color" value={plane.paint.body} onPick={(body) => change({ body })} />
      </div>
      <div>
        <p>Trim</p>
        <Swatches label="Trim color" value={plane.paint.trim} onPick={(trim) => change({ trim })} />
      </div>
      <div>
        <p>Marking</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Marking">
          {PLANE_MARKS.map((mark) => (
            <button key={mark} className="chip px-3" aria-pressed={plane.paint.mark === mark} onClick={() => change({ mark })}>
              {mark}
            </button>
          ))}
        </div>
      </div>
      <p className="text-base text-pencil">Changing its look is free.</p>
    </div>
  )
}
