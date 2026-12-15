import { useEffect, useState } from 'react'
import { newId } from '../db/newId'
import { SketchCard } from '../ui/SketchCard'
import { DESTINATIONS } from './logic/catalog'
import {
  deliveriesOpen,
  destination,
  orderInfo,
  parcelsFlying,
  planOrder,
  planTrip,
  sendOrder,
  sendTrip,
  tripPay,
} from './logic/planes'
import { collect } from './logic/rules'
import { boardFor, boardPay, isEndless, planBoard, sendBoard, sentToday, VIP_AT, vipSlots } from './logic/endless'
import { useWorkday } from './staffClock'
import type { GameSave, Plane } from './logic/types'
import { play } from './save'
import { count, timeLeft } from './text'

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
                {f.label ? capitalize(f.label) : (destination(f.target)?.name ?? orderInfo(f.target).customer)}, {count(f.parcels, 'parcel')}
              </span>
              <span className="text-pencil">{f.returnsAt <= now ? "It's back!" : timeLeft(f.returnsAt - now)}</span>
            </li>
          ))}
        </ul>
      )}
      <Orders save={save} onSend={() => setNow(Date.now())} />
      {isEndless(save) && <Board save={save} onSend={() => setNow(Date.now())} />}
      <p className="text-base text-pencil">Each parcel is wrapped from 1 note. Fuel comes out of the payment.</p>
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
                  {ready ? `${trip.planes[0]!.name} takes ${count(trip.parcels, 'parcel')}. ${earnings(trip.planes[0]!, place, trip.parcels)}` : trip.problem}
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

/** "Earns 26 coins (fuel 12, tips 2)." */
function earnings(...trip: Parameters<typeof tripPay>): string {
  const { total, fuel, tips } = tripPay(...trip)
  return `Earns ${count(total, 'coin')} (fuel ${fuel}${tips > 0 ? `, tips ${tips}` : ''}).`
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

const capitalize = (text: string) => text[0]!.toUpperCase() + text.slice(1)

/** Endless mode's daily delivery board. */
function Board({ save, onSend }: { save: GameSave; onSend: () => void }) {
  const today = useWorkday()
  const vips = vipSlots(save)
  return (
    <div className="mb-3">
      <h3 className="text-xl">Today's board</h3>
      <p className="text-base text-pencil">
        New customers every day, paying extra.{' '}
        {vips === 0
          ? `At ${VIP_AT[0]} reputation, VIPs start calling.`
          : vips < VIP_AT.length
            ? `At ${VIP_AT[1]} reputation, a second VIP calls each day.`
            : 'Two VIPs call each day.'}
      </p>
      <ul className="divide-y divide-ink/15">
        {boardFor(save, today).map((job) => {
          const sent = sentToday(save, today, job.slot)
          const trip = planBoard(save, job, today)
          const ready = !('problem' in trip)
          return (
            <li key={job.slot} className={`py-1.5 ${job.vip ? 'bg-sticky px-2' : ''}`}>
              <p>
                {capitalize(job.customer)}
                {job.vip && <span className="font-brush"> VIP</span>}
              </p>
              <p className="text-base text-pencil">
                {job.place.name}, {job.place.km} km, {job.place.kg} kg. {sent} of {job.parcels} sent, {job.bonus}% extra
                {job.vip && ', and half again'}.
              </p>
              <div className="flex items-center gap-3">
                <span className="flex-1 text-base">
                  {ready
                    ? `${trip.planes[0]!.name} takes ${count(trip.parcels, 'parcel')}. Earns ${count(boardPay(trip.planes[0]!, job, trip.parcels).total, 'coin')}.`
                    : trip.problem}
                </span>
                <button
                  className="btn"
                  disabled={!ready}
                  aria-label={`Send a plane for ${job.customer}`}
                  onClick={() => {
                    onSend()
                    void play((s) => sendBoard(s, job.slot, today, newId(), Date.now()))
                  }}
                >
                  Send
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const names = (planes: Plane[]) => new Intl.ListFormat('en').format(planes.map((p) => p.name))
