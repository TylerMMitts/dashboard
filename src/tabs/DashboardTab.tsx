import { DeviceCard } from '../app/DeviceCard'
import { TodayTasks } from '../calendar/TodayTasks'
import { InboxTray } from '../claude/InboxTray'
import { useInbox } from '../claude/useClaude'
import { parseDay } from '../calendar/dates'
import { useDoneCounts, useToday } from '../calendar/useCalendar'
import { ALL_DONE_BONUS } from '../game/logic/catalog'
import { shopTitle } from '../game/logic/hero'
import { QuoteLetter } from '../game/Letter'
import { pinLetter, pinnedQuote } from '../game/logic/letters'
import { play, useAllDonePaid, useGame } from '../game/save'
import { StillScene } from '../game/scene/Scene'
import { SketchCard } from '../ui/SketchCard'

/** Tabs are where the dashboard and the game may meet; their own folders never import each other. */
export function DashboardTab() {
  const today = useToday()
  const done = useDoneCounts(today)
  const game = useGame()
  const allDone = useAllDonePaid(today)
  const waiting = useInbox()?.some((i) => !i.doneAt)
  const pinned = game ? pinnedQuote(game) : null

  return (
    <>
      <h1 className="mb-6 text-4xl sm:text-5xl">
        {parseDay(today).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      </h1>
      <div className="grid gap-6 md:grid-cols-2">
        <SketchCard title="Today's tasks">
          <div data-inbox-drop={today} className="-m-2 p-2">
            <TodayTasks />
          </div>
          {allDone && (
            <p className="mt-4 bg-sticky px-3 py-1">
              Everything for today is done! The shop got a bonus of {ALL_DONE_BONUS} coins.
            </p>
          )}
        </SketchCard>

        {pinned && (
          <SketchCard title="Pinned">
            <QuoteLetter letter={pinned} />
            <button className="btn mt-3" onClick={() => void play((s) => pinLetter(s, null))}>
              Unpin
            </button>
          </SketchCard>
        )}

        <SketchCard title={game ? shopTitle(game) : 'Your shop'} className="md:row-span-2">
          {game && (
            <>
              <StillScene save={game} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-pencil">
                  {game.worldNotes.length === 0
                    ? 'Each task you finish drops a sticky note here.'
                    : `${game.worldNotes.length === 1 ? '1 sticky note is' : `${game.worldNotes.length} sticky notes are`} waiting${game.heroName && ` for ${game.heroName}`}.`}
                </p>
                <a className="btn" href="#/game">
                  Visit the shop
                </a>
              </div>
            </>
          )}
        </SketchCard>

        {waiting && (
          <SketchCard title="From the Claude inbox">
            <InboxTray mode="own" today={today} hideEmpty />
          </SketchCard>
        )}

        <SketchCard title="Quick stats">
          <dl className="flex flex-wrap gap-x-10 gap-y-3">
            <Stat label="done today" value={done?.today} />
            <Stat label="in the last 7 days" value={done?.week} />
            <Stat label="notes in the shop" value={game?.stockpile} />
            <Stat label="Paper Coins" value={game?.coins} />
          </dl>
        </SketchCard>

        <DeviceCard />
      </div>
    </>
  )
}

function Stat({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-base text-pencil">{label}</dt>
      <dd className="font-brush text-4xl leading-none">{value ?? '…'}</dd>
    </div>
  )
}
