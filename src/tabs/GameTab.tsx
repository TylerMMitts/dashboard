import { useEffect, useState } from 'react'
import { useToday } from '../calendar/useCalendar'
import { Design } from '../game/Design'
import { ALL_DONE_BONUS, CARRY_LIMIT } from '../game/logic/catalog'
import { heroName } from '../game/logic/hero'
import { Milo } from '../game/logic/milo'
import { foldPlane, whyNoFold } from '../game/logic/planes'
import { deposit } from '../game/logic/rules'
import { newId } from '../db/newId'
import type { GameSave, WorldNote } from '../game/logic/types'
import { NameHero } from '../game/NameHero'
import { Panel } from '../game/Panel'
import { play, useAllDonePaid, useGame } from '../game/save'
import { Scene } from '../game/scene/Scene'
import { bringAllIn, skipWelcome, welcomeBack } from '../game/logic/endless'
import { heroNotes, useWorkday } from '../game/staffClock'
import { StoryDialogue } from '../game/StoryCards'
import { RecyclePicker } from '../game/Recycle'
import { FlightBoard, PlanePicker } from '../game/Deliveries'
import { parkedPlanes } from '../game/scene/World'
import type { Pinned } from '../game/scene/Scene'
import { ACROSS, HIRING_BOARD, RECYCLING_BIN, SALE_SIGNS, WORKBENCH } from '../game/logic/world'
import { Lines } from '../game/Factory'
import { hasLines } from '../game/logic/factory'
import { HiringPicker, WorkerPicker } from '../game/Staff'
import { lettersOf } from '../game/logic/letters'
import type { JobId } from '../game/logic/staff'
import { WorkshopPicker } from '../game/PlaneCards'
import { BuildPicker } from '../game/Build'
import { signOffers, upgradeInfo } from '../game/logic/rules'

export function GameTab() {
  const save = useGame()
  if (!save) return null
  return save.heroName ? <Game save={save} /> : <NameHero />
}

function Game({ save }: { save: GameSave }) {
  const today = useWorkday()
  const allDone = useAllDonePaid(useToday())
  // Ids never repeat, so this only grows: a note Milo picked up is never drawn on the grass again.
  const [taken, setTaken] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [designing, setDesigning] = useState(false)
  /** Says how folding went, until the next errand. */
  const [message, setMessage] = useState<string | null>(null)
  const [justFolded, setJustFolded] = useState<string | null>(null)
  /** Which thing in the world has its little window open. */
  const [open, setOpen] = useState<
    { bin: true } | { bench: true } | { hiring: true } | { factory: true } | { worker: JobId } | { planeId: string } | { signId: string } | null
  >(null)
  const [milo] = useState(
    () =>
      new Milo({
        pickUp: (note) => setTaken((old) => new Set(old).add(note.id)),
        deposit: (notes) => {
          setBusy(false)
          const ids = notes.map((note) => note.id)
          const release = () => ids.forEach((id) => heroNotes.delete(id))
          play((s) => deposit(s, ids)).then(release, (error: unknown) => {
            release()
            // Still safe in the save: put them back on the grass to collect again.
            console.error('Could not deposit the notes', error)
            setTaken((old) => new Set([...old].filter((id) => !ids.includes(id))))
          })
        },
      }),
  )
  // For trying things out from the browser console during development.
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { milo })
  }, [milo])
  // Leaving the tab ends the trip, so its notes are free again.
  useEffect(() => () => heroNotes.clear(), [])

  const hero = heroName(save)
  const claimed = save.employees.find((e) => e.job === 'runner')?.claim
  const waiting = save.worldNotes.filter((note) => !taken.has(note.id) && note.id !== claimed)

  function fetch(note: WorldNote): boolean {
    if (note.id === claimed || !milo.fetch(note)) return false
    heroNotes.add(note.id)
    return true
  }

  /** Tapping the folding table: walk over, then fold a plane from the shop's notes. */
  function fold() {
    const problem = whyNoFold(save)
    if (problem) return setMessage(problem)
    const started = milo.goFold(() => {
      const id = newId()
      play((s) => foldPlane(s, id)).then(
        (folded) => {
          setBusy(milo.busy)
          if (!folded) return setMessage("Couldn't fold one after all: the notes or the space ran out.")
          setJustFolded(id)
          setMessage(`${hero} folded a new plane. It's waiting in its space, ready for deliveries.`)
        },
        (error: unknown) => {
          setBusy(milo.busy)
          console.error('Could not fold a plane', error)
          setMessage('Something went wrong folding that plane. Nothing was used up.')
        },
      )
    })
    if (!started) return setMessage(`${hero} is fetching notes. Try the table again after.`)
    setBusy(true)
    setMessage(`${hero} is heading to the folding table.`)
  }

  /** The little window open over something in the world, if any. */
  function pinnedWindow(): Pinned | null {
    const onClose = () => setOpen(null)
    if (open && 'bin' in open) {
      return { at: [RECYCLING_BIN.x0, RECYCLING_BIN.y0, 0.9], label: 'Recycling bin', children: <RecyclePicker save={save} hero={hero} />, onClose }
    }
    const done = (text: string) => {
      setOpen(null)
      setMessage(text)
    }
    if (open && 'factory' in open) {
      if (!hasLines(save)) return null
      return { at: [(ACROSS.x0 + ACROSS.x1 - 1) / 2, (ACROSS.y0 + ACROSS.y1 - 1) / 2, 2], label: 'Factory Floor', children: <Lines save={save} />, onClose }
    }
    if (open && 'hiring' in open) {
      if (!save.upgrades.includes('plane-workshop')) return null
      return { at: [HIRING_BOARD.x, HIRING_BOARD.y, HIRING_BOARD.z], label: 'Hiring board', children: <HiringPicker save={save} />, onClose }
    }
    if (open && 'worker' in open) {
      // Someone off duty goes home, so there's no one to point at.
      const employee = save.employees.find((e) => e.job === open.worker && e.on)
      if (!employee) return null
      return { at: { worker: employee.job, z: 1.5 }, label: employee.name, children: <WorkerPicker save={save} job={employee.job} />, onClose }
    }
    if (open && 'bench' in open) {
      // Only while the workshop stands; the window follows the bench.
      if (!save.upgrades.includes('plane-workshop')) return null
      return { at: [WORKBENCH.x, WORKBENCH.y, WORKBENCH.z + 0.4], label: 'Workbench', children: <WorkshopPicker save={save} />, onClose }
    }
    if (open && 'signId' in open) {
      // A sign with nothing left on it is gone, and so is its window.
      const sign = SALE_SIGNS.find((s) => s.id === open.signId)
      const offers = sign ? signOffers(save, sign) : []
      if (!sign || offers.length === 0) return null
      const label = sign.id === 'shop' ? 'For the shop' : `For sale: ${upgradeInfo(offers[0]!).name}`
      return { at: [sign.at.x, sign.at.y, 1.4], label, children: <BuildPicker save={save} sign={sign} onBought={done} />, onClose }
    }
    // A plane that took off or isn't drawn any more has nothing to point at.
    const spot = open && 'planeId' in open && parkedPlanes(save).find((s) => s.plane.id === open.planeId)
    if (!spot) return null
    const onSent = (text: string) => {
      setOpen(null)
      setMessage(text)
    }
    return { at: [spot.x, spot.y, 0.6], label: spot.plane.name, children: <PlanePicker save={save} plane={spot.plane} onSent={onSent} />, onClose }
  }

  function sendMilo() {
    setMessage(null)
    for (const note of waiting) if (!fetch(note)) break
    setBusy(milo.busy)
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-x-8 gap-y-2">
        <h1 className="mr-auto text-4xl">The Paper Trail</h1>
        <dl className="flex gap-7">
          <Count label="coins" value={save.coins} />
          <Count label="notes" value={save.stockpile} />
          <Count label="planes" value={save.planes.length} />
          <Count label="reputation" value={save.reputation} />
        </dl>
      </div>

      {designing ? (
        <Design save={save} onDone={() => setDesigning(false)} />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="lg:sticky lg:top-4">
            {welcomeBack(save, today) && (
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 bg-sticky px-3 py-2" role="status">
                <p className="min-w-48 flex-1">
                  Welcome back! {save.worldNotes.length === 1 ? '1 sticky note is' : `${save.worldNotes.length} sticky notes are`} waiting from
                  your finished tasks.
                </p>
                <button className="btn btn-main" onClick={() => void play((s) => bringAllIn(s, today))}>
                  Bring them all in
                </button>
                <button className="btn" onClick={() => void play((s) => skipWelcome(s, today))}>
                  I'll fetch them
                </button>
              </div>
            )}
            {lettersOf(save).some((l) => l.quote && !l.read) && (
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 bg-sticky px-3 py-2" role="status">
                <p className="min-w-48 flex-1">A letter arrived for the museum.</p>
                <button className="btn" onClick={() => document.getElementById('museum-letters')?.scrollIntoView({ behavior: 'smooth' })}>
                  Read it
                </button>
              </div>
            )}
            <div className="sketch h-[min(58dvh,32rem)] bg-sheet">
              <div className="scene-clip">
                <Scene
                  save={save}
                  milo={milo}
                  taken={taken}
                  onFold={fold}
                  onBin={() => setOpen(open && 'bin' in open ? null : { bin: true })}
                  onFactory={() => {
                    setMessage(null)
                    setOpen(open && 'factory' in open ? null : { factory: true })
                  }}
                  onHiring={() => {
                    setMessage(null)
                    setOpen(open && 'hiring' in open ? null : { hiring: true })
                  }}
                  onWorker={(job) => {
                    setMessage(null)
                    setOpen(open && 'worker' in open && open.worker === job ? null : { worker: job })
                  }}
                  onBench={() => {
                    setMessage(null)
                    setOpen(open && 'bench' in open ? null : { bench: true })
                  }}
                  onSign={(sign) => {
                    setMessage(null)
                    setOpen(open && 'signId' in open && open.signId === sign.id ? null : { signId: sign.id })
                  }}
                  onPlane={(plane) => {
                    setMessage(null)
                    setOpen(open && 'planeId' in open && open.planeId === plane.id ? null : { planeId: plane.id })
                  }}
                  pinned={pinnedWindow()}
                  justFolded={justFolded}
                  onNote={(note) => {
                    setMessage(null)
                    fetch(note)
                    setBusy(milo.busy)
                  }}
                />
                <FlightBoard save={save} />
              </div>
            </div>
            {save.story.showing && <StoryDialogue key={save.story.showing} sceneId={save.story.showing} hero={hero} />}
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <button className="btn btn-main" disabled={waiting.length === 0 || busy} onClick={sendMilo}>
                Send {hero}
              </button>
              {save.upgrades.includes('open-sign') && (
                <button
                  className="btn"
                  onClick={() => {
                    setOpen(null)
                    setDesigning(true)
                  }}
                >
                  Decorate
                </button>
              )}
              <p className="min-w-48 flex-1" role="status">
                {message ??
                  (busy
                  ? `${hero} is on the way.`
                  : waiting.length === 0
                    ? 'The grass is clear. Finish a task on your calendar and a sticky note will land here.'
                    : `${waiting.length === 1 ? '1 sticky note is' : `${waiting.length} sticky notes are`} waiting. ${hero} can carry ${CARRY_LIMIT} at a time.`)}
              </p>
            </div>
            {allDone && (
              <p className="mt-3 inline-block bg-sticky px-3 py-1">
                Everything planned for today is done! Bonus: {ALL_DONE_BONUS} coins.
              </p>
            )}
          </div>
          <Panel save={save} />
        </div>
      )}
    </>
  )
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse items-center">
      <dt className="text-sm text-pencil">{label}</dt>
      {/* Keyed by value, so the little bounce replays on every change. */}
      <dd key={value} className="count-bump font-brush text-3xl leading-none">
        {value}
      </dd>
    </div>
  )
}
