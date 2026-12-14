import { TodayTasks } from '../calendar/TodayTasks'
import { parseDay } from '../calendar/dates'
import { useDoneCounts, useToday } from '../calendar/useCalendar'
import { ShopSketch } from '../ui/ShopSketch'
import { SketchCard } from '../ui/SketchCard'

export function DashboardTab() {
  const today = useToday()
  const done = useDoneCounts(today)

  return (
    <>
      <h1 className="mb-6 text-4xl sm:text-5xl">
        {parseDay(today).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      </h1>
      <div className="grid gap-6 md:grid-cols-2">
        <SketchCard title="Today's tasks">
          <TodayTasks />
        </SketchCard>

        <SketchCard title="Milo's shop" className="md:row-span-2">
          <ShopSketch />
          <p className="mt-3 text-pencil">
            Just a drawing for now. In the game (step 4), each finished task drops a sticky note here for Milo to
            collect.
          </p>
        </SketchCard>

        <SketchCard title="Quick stats">
          <dl className="flex gap-10">
            <Stat label="done today" value={done?.today} />
            <Stat label="in the last 7 days" value={done?.week} />
          </dl>
          <p className="mt-3 text-base text-pencil">Sticky notes and Paper Coins join these once the game exists.</p>
        </SketchCard>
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
