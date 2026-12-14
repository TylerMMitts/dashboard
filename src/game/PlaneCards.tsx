import { useEffect, useState } from 'react'
import { newId } from '../db/newId'
import { SketchCard } from '../ui/SketchCard'
import { DESTINATIONS, NOTES_PER_PLANE, PART_IDS, PARTS } from './logic/catalog'
import {
  ability,
  canFold,
  canUpgradePart,
  deliveriesOpen,
  destination,
  foldPlane,
  isFlying,
  orderInfo,
  parcelsFlying,
  partPrice,
  planOrder,
  planTrip,
  sendOrder,
  sendTrip,
  setReserved,
  spaces,
  upgradePart,
} from './logic/planes'
import { collect } from './logic/rules'
import type { GameSave, Plane } from './logic/types'
import { play } from './save'
import { count, priceText, timeLeft } from './text'

export function Planes({ save }: { save: GameSave }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = deliveriesOpen(save)
  if (!open) return null

  const total = spaces(save)
  const full = save.planes.length >= total
  return (
    <SketchCard title="Planes">
      <p className="mb-2">
        {save.planes.length} of {total} spaces used.
        {full && <span className="text-pencil"> A hangar makes room for more.</span>}
      </p>
      <ul className="divide-y divide-ink/15">
        {save.planes.map((plane) => (
          <PlaneRow
            key={plane.id}
            save={save}
            plane={plane}
            open={openId === plane.id}
            onToggle={() => setOpenId(openId === plane.id ? null : plane.id)}
          />
        ))}
      </ul>
      <button className="btn mt-3 w-full" disabled={!canFold(save)} onClick={() => void play((s) => foldPlane(s, newId()))}>
        Fold a plane ({NOTES_PER_PLANE} notes)
      </button>
    </SketchCard>
  )
}

function PlaneRow({ save, plane, open, onToggle }: { save: GameSave; plane: Plane; open: boolean; onToggle: () => void }) {
  const flying = isFlying(save, plane)
  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        <span className="flex-1">
          {plane.name}
          {flying ? <span className="text-pencil"> (flying)</span> : plane.reserved && <span className="text-pencil"> (in reserve)</span>}
          <span className="block text-base text-pencil">
            {count(ability(plane, 'hold'), 'parcel')}, {ability(plane, 'frame')} kg, {ability(plane, 'wings')} km
          </span>
        </span>
        <button className="btn" aria-expanded={open} aria-label={`${plane.name} details`} onClick={onToggle}>
          {open ? 'Close' : 'Details'}
        </button>
      </div>
      {open && (
        <div className="mt-2 border-l-2 border-ink/30 pl-3">
          <label className="flex min-h-11 items-center gap-2">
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
          {save.upgrades.includes('plane-workshop') ? (
            <ul>
              {PART_IDS.map((part) => {
                const { name, blurb, levels } = PARTS[part]
                const price = partPrice(plane, part)
                return (
                  <li key={part} className="flex items-center gap-2 py-1">
                    <span className="flex-1 text-base">
                      {name}
                      <span className="block text-pencil">
                        {ability(plane, part)}
                        {price && ` → ${levels[plane.parts[part] + 1]}`} {blurb}
                      </span>
                      {price && <span className="block">{priceText(price)}</span>}
                    </span>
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
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-base text-pencil">Upgrades need a Plane Workshop.</p>
          )}
          {flying && <p className="text-base text-pencil">You can upgrade it when it's back.</p>}
        </div>
      )}
    </li>
  )
}

export function Deliveries({ save }: { save: GameSave }) {
  const [now, setNow] = useState(() => Date.now())
  const flying = save.flights.length > 0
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

  const back = save.flights.filter((f) => f.returnsAt <= now).length
  return (
    <SketchCard title="Deliveries">
      {back > 0 && (
        <button className="btn btn-main mb-3 w-full" onClick={() => void play((s) => collect(s, Date.now()))}>
          {back === 1 ? 'Welcome a plane home' : `Welcome ${back} flights home`}
        </button>
      )}
      {flying && (
        <ul className="mb-3 border-b-2 border-ink pb-2">
          {save.flights.map((f) => (
            <li key={f.id} className="flex justify-between gap-3">
              <span>
                {destination(f.target)?.name ?? orderInfo(f.target).customer}, {count(f.parcels, 'parcel')}
              </span>
              <span className="text-pencil">{f.returnsAt <= now ? "It's back!" : timeLeft(f.returnsAt - now)}</span>
            </li>
          ))}
        </ul>
      )}
      <Orders save={save} onSend={() => setNow(Date.now())} />
      <p className="text-base text-pencil">Each parcel is wrapped from 1 note.</p>
      <ul className="divide-y divide-ink/15">
        {DESTINATIONS.map((place) => {
          const trip = planTrip(save, place)
          const ready = !('problem' in trip)
          return (
            <li key={place.id} className="flex items-center gap-3 py-1.5">
              <span className="flex-1">
                {place.name}
                <span className="block text-base text-pencil">
                  {place.km} km, {place.kg} kg, {place.coins} coins a parcel
                </span>
                <span className="block text-base">
                  {ready ? `${trip.planes[0]!.name} takes ${count(trip.parcels, 'parcel')}` : trip.problem}
                </span>
              </span>
              <button
                className="btn"
                disabled={!ready}
                aria-label={`Send a plane to ${place.name.toLowerCase()}`}
                onClick={() => {
                  setNow(Date.now())
                  void play((s) => sendTrip(s, place.id, newId(), Date.now()))
                }}
              >
                Send
              </button>
            </li>
          )
        })}
      </ul>
    </SketchCard>
  )
}

function Orders({ save, onSend }: { save: GameSave; onSend: () => void }) {
  return save.orders.map((order) => {
    const info = orderInfo(order.id)
    const trip = planOrder(save, order)
    const ready = !('problem' in trip)
    const inAir = parcelsFlying(save, order.id)
    return (
      <div key={order.id} className="mb-3 bg-sticky px-3 py-2">
        <p>
          <span className="font-brush text-lg">{info.customer}</span>
          {info.allAtOnce && <span className="text-base"> (big order)</span>}
        </p>
        <p className="text-base">{info.wants}.</p>
        <p className="text-base">
          {count(info.parcels, 'parcel')}
          {info.allAtOnce && ' at once'}, {info.kg} kg each, {info.km} km. Pays {info.coins} coins, {info.reputation} reputation.
        </p>
        {!info.allAtOnce && info.parcels > 1 && (
          <p className="text-base">
            {order.delivered} of {info.parcels} delivered{inAir > 0 && `, ${inAir} on the way`}.
          </p>
        )}
        <p className="mt-1 text-base">
          {ready ? `${names(trip.planes)} can take ${count(trip.parcels, 'parcel')} now.` : `${trip.problem}.`}
        </p>
        <button
          className="btn mt-1"
          disabled={!ready}
          aria-label={`Send the order for ${info.customer}`}
          onClick={() => {
            onSend()
            void play((s) => sendOrder(s, order.id, newId(), Date.now()))
          }}
        >
          {ready ? `Send ${count(trip.parcels, 'parcel')}` : 'Send'}
        </button>
      </div>
    )
  })
}

const names = (planes: Plane[]) => new Intl.ListFormat('en').format(planes.map((p) => p.name))
