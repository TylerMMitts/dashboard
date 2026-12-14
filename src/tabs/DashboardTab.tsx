import { ShopSketch } from '../ui/ShopSketch'
import { SketchCard } from '../ui/SketchCard'

// No data sources exist yet, so every card says so rather than showing invented numbers.
export function DashboardTab() {
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <>
      <h1 className="mb-6 text-4xl sm:text-5xl">{today}</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <SketchCard title="Today's tasks">
          <p>No tasks yet.</p>
          <p className="mt-1 text-pencil">You can add and tick them off once the calendar is built (step 2).</p>
        </SketchCard>

        <SketchCard title="Milo's shop" className="md:row-span-2">
          <ShopSketch />
          <p className="mt-3 text-pencil">
            Just a drawing for now. In the game (step 4), each finished task drops a sticky note here for Milo to
            collect.
          </p>
        </SketchCard>

        <SketchCard title="Quick stats">
          <p className="text-pencil">Tasks done, notes in the stockpile, and Paper Coins will be counted here.</p>
        </SketchCard>
      </div>
    </>
  )
}
