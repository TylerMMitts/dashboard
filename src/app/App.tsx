import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { ClaudeTab } from '../tabs/ClaudeTab'
import { DashboardTab } from '../tabs/DashboardTab'
import { GradTab } from '../tabs/GradTab'
import { JobsTab } from '../tabs/JobsTab'
import { UnfinishedTab } from '../tabs/UnfinishedTab'
import { switchVersion, useUpdateReady } from './offline'
import { TabBar } from './TabBar'
import { TABS, type TabId } from './tabs'
import { useHashTab } from './useHashTab'

// Loaded only when opened: the calendar library is most of the bundle, and Notes brings its own fonts.
const CalendarTab = lazy(() => import('../tabs/CalendarTab').then((m) => ({ default: m.CalendarTab })))
const GameTab = lazy(() => import('../tabs/GameTab').then((m) => ({ default: m.GameTab })))
const NotesTab = lazy(() => import('../tabs/NotesTab').then((m) => ({ default: m.NotesTab })))

const TAB_VIEWS: Record<TabId, ComponentType> = {
  dashboard: DashboardTab,
  calendar: CalendarTab,
  unfinished: UnfinishedTab,
  notes: NotesTab,
  claude: ClaudeTab,
  grad: GradTab,
  jobs: JobsTab,
  game: GameTab,
}

export function App() {
  const active = useHashTab()
  const View = TAB_VIEWS[active]
  const updateReady = useUpdateReady()

  useEffect(() => {
    document.title = `${TABS.find((tab) => tab.id === active)!.label} · Paper Trail`
    window.scrollTo(0, 0)
  }, [active])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 sm:px-6 sm:pt-4 sm:pb-12">
      <TabBar active={active} />
      {updateReady && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 bg-sticky px-3 py-2" role="status">
          <p className="min-w-48 flex-1">A new version of Paper Trail is ready. Your data stays as it is.</p>
          <button className="btn btn-main" onClick={switchVersion}>
            Switch now
          </button>
        </div>
      )}
      <main className="pt-6 sm:pt-8">
        <Suspense fallback={<p className="text-pencil">Turning the page…</p>}>
          <View />
        </Suspense>
      </main>
    </div>
  )
}
