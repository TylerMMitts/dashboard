import { useEffect, useState } from 'react'
import { newId } from '../db/newId'
import { SketchCard } from '../ui/SketchCard'
import { DESTINATIONS } from './logic/catalog'
import { boardFor, boardPay, isEndless, planBoard, sendBoard, sentToday, VIP_AT, vipSlots } from './logic/endless'
import {
  ability,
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
import type { GameSave, Plane } from './logic/types'
import { ReserveSwitch } from './PlaneCards'
import { play } from './save'
import { useWorkday } from './staffClock'
import { count, timeLeft } from './text'

/**
 * Deliveries happen in the game window: tap a parked plane and `PlanePicker` opens pinned above it, and `FlightBoard`
 * sits in the window's corner while planes are out. The side card only says so.
 */
export function Deliveries({ save }: { save: GameSave }) {
  if (!deliveriesOpen(save)) {
    return (
      <SketchCard title="Deliveries">
        <p className="text-pencil">Hang up an OPEN sign and customers will start asking for paper planes.</p>
      </SketchCard>
    )
  }
  return (
    <SketchCard title="Deliveries">
      <p className="text-base text-pencil">
        {save.planes.length === 0
          ? 'Fold a plane at the folding table in the shop, then tap it where it parks to send it.'
          : 'Tap a parked plane in the game to send it somewhere. Planes in a hangar show once you walk inside.'}
      </p>
      {save.orders.length > 0 && (
        <p className="mt-2 text-base">
          Waiting: {new Intl.ListFormat('en').format(save.orders.map((o) => orderInfo(o.id).customer.replace(/^The /, 'the ')))}.
        </p>
      )}
    </SketchCard>
  )
}

/** What pops up over a parked plane: where it can go, with this plane's load and pay. */
export function PlanePicker({ save, plane, onSent }: { save: GameSave; plane: Plane; onSent: (message: string) => void }) {
  const today = useWorkday()

  function send(rule: (s: GameSave) => GameSave, where: string) {
    void play(rule).then((sent) => onSent(sent ? `${plane.name} is off to ${where}.` : "That plane couldn't go after all. Try again."))
  }

  return (
    <div className="grid gap-2">
      <p className="text-base text-pencil">
        Carries {count(ability(plane, 'capacity'), 'parcel')}, up to {ability(plane, 'lift')} kg, {ability(plane, 'range')} km.
      </p>
      <ReserveSwitch plane={plane} />

      {save.orders.map((order) => {
        const info = orderInfo(order.id)
        const trip = planOrder(save, order, plane.id)
        const ready = !('problem' in trip)
        const inAir = parcelsFlying(save, order.id)
        const others = ready ? trip.planes.filter((p) => p.id !== plane.id) : []
        return (
          <div key={order.id} className="bg-sticky px-2.5 py-1.5">
            <p>
              <span className="font-brush text-lg">{info.customer}</span>
              {info.allAtOnce && <span className="text-base"> (big order)</span>}
            </p>
            <p className="text-base">
              {info.wants}. {count(info.parcels, 'parcel')}
              {info.allAtOnce && ' at once'}, {info.kg} kg, {info.km} km. Pays {info.coins} coins, {info.reputation} reputation.
              {!info.allAtOnce && info.parcels > 1 && ` ${order.delivered} of ${info.parcels} delivered${inAir > 0 ? `, ${inAir} on the way` : ''}.`}
            </p>
            <p className="text-base">
              {ready
                ? others.length > 0 || !trip.planes.some((p) => p.id === plane.id)
                  ? `${names(trip.planes)} would go, with ${count(trip.parcels, 'parcel')}.`
                  : `Takes ${count(trip.parcels, 'parcel')}.`
                : `${trip.problem}.`}
            </p>
            {(ready || trip.problem !== 'On its way') && (
              <button
                className="btn mt-1"
                disabled={!ready}
                aria-label={`Send the order for ${info.customer}`}
                onClick={() => send((s) => sendOrder(s, order.id, newId(), Date.now(), plane.id), info.customer.replace(/^The /, 'the '))}
              >
                {ready ? `Send ${count(trip.parcels, 'parcel')}` : 'Send'}
              </button>
            )}
          </div>
        )
      })}

      {isEndless(save) && (
        <div>
          <h4 className="text-lg">Today's board</h4>
          <p className="text-base text-pencil">
            {vipSlots(save) === 0 ? `VIPs start calling at ${VIP_AT[0]} reputation.` : 'VIPs pay half again.'}
          </p>
          <ul className="divide-y divide-ink/15">
            {boardFor(save, today).map((job) => {
              const trip = planBoard(save, job, today, plane.id)
              const ready = !('problem' in trip)
              return (
                <Row
                  key={job.slot}
                  title={`${capitalize(job.customer)}${job.vip ? ' (VIP)' : ''}`}
                  about={`${job.place.name}, ${job.place.km} km, ${job.place.kg} kg. ${sentToday(save, today, job.slot)} of ${job.parcels} sent.`}
                  result={ready ? `Takes ${count(trip.parcels, 'parcel')}, earns ${count(boardPay(plane, job, trip.parcels).total, 'coin')}.` : trip.problem}
                  ready={ready}
                  label={`Send ${plane.name} for ${job.customer}`}
                  highlight={job.vip}
                  onSend={() => send((s) => sendBoard(s, job.slot, today, newId(), Date.now(), plane.id), job.customer)}
                />
              )
            })}
          </ul>
        </div>
      )}

      <div>
        <h4 className="text-lg">Everyday deliveries</h4>
        <p className="text-base text-pencil">A note per parcel. Fuel comes out of the pay.</p>
        <ul className="divide-y divide-ink/15">
          {DESTINATIONS.map((place) => {
            const trip = planTrip(save, place, plane.id)
            const ready = !('problem' in trip)
            return (
              <Row
                key={place.id}
                title={place.name}
                about={`${place.km} km, ${place.kg} kg, ${place.coins} coins a parcel.`}
                result={ready ? `Takes ${count(trip.parcels, 'parcel')}. ${earnings(plane, place, trip.parcels)}` : trip.problem}
                ready={ready}
                label={`Send ${plane.name} to ${place.name.toLowerCase()}`}
                onSend={() => send((s) => sendTrip(s, place.id, newId(), Date.now(), plane.id), place.name.toLowerCase())}
              />
            )
          })}
        </ul>
      </div>
    </div>
  )
}

function Row(props: { title: string; about: string; result: string; ready: boolean; label: string; highlight?: boolean; onSend: () => void }) {
  return (
    <li className={`flex items-center gap-2 py-1.5 ${props.highlight ? 'bg-sticky px-2' : ''}`}>
      <span className="min-w-0 flex-1">
        {props.title}
        <span className="block text-base text-pencil">{props.about}</span>
        <span className="block text-base">{props.result}</span>
      </span>
      <button className="btn" disabled={!props.ready} aria-label={props.label} onClick={props.onSend}>
        Send
      </button>
    </li>
  )
}

/** Planes out on deliveries, in the corner of the game window, and a button to welcome back the ones that landed. */
export function FlightBoard({ save }: { save: GameSave }) {
  const [now, setNow] = useState(() => Date.now())
  const flying = save.flights.length > 0
  useEffect(() => {
    if (!flying) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [flying])
  if (!flying) return null

  const back = save.flights.filter((f) => f.returnsAt <= now).length
  return (
    <div className="flight-board">
      <ul>
        {save.flights.map((f) => (
          <li key={f.id} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {f.label ? capitalize(f.label) : (destination(f.target)?.name ?? orderInfo(f.target).customer)}
            </span>
            <span className="shrink-0 text-pencil">{f.returnsAt <= now ? 'back!' : timeLeft(f.returnsAt - now)}</span>
          </li>
        ))}
      </ul>
      {back > 0 && (
        <button className="btn btn-main mt-1.5 w-full" onClick={() => void play((s) => collect(s, Date.now()))}>
          {back === 1 ? 'Welcome a plane home' : `Welcome ${back} flights home`}
        </button>
      )}
    </div>
  )
}

/** "Earns 26 coins (fuel 12, tips 2)." */
function earnings(...trip: Parameters<typeof tripPay>): string {
  const { total, fuel, tips } = tripPay(...trip)
  return `Earns ${count(total, 'coin')} (fuel ${fuel}${tips > 0 ? `, tips ${tips}` : ''}).`
}

const capitalize = (text: string) => text[0]!.toUpperCase() + text.slice(1)
const names = (planes: Plane[]) => new Intl.ListFormat('en').format(planes.map((p) => p.name))
