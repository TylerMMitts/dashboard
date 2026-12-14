import { useEffect, type ComponentType } from 'react'
import { CalendarTab } from '../tabs/CalendarTab'
import { ClaudeTab } from '../tabs/ClaudeTab'
import { DashboardTab } from '../tabs/DashboardTab'
import { GameTab } from '../tabs/GameTab'
import { GradTab } from '../tabs/GradTab'
import { NotesTab } from '../tabs/NotesTab'
import { TabBar } from './TabBar'
import { TABS, type TabId } from './tabs'
import { useHashTab } from './useHashTab'

const TAB_VIEWS: Record<TabId, ComponentType> = {
  dashboard: DashboardTab,
  calendar: CalendarTab,
  notes: NotesTab,
  claude: ClaudeTab,
  grad: GradTab,
  game: GameTab,
}

export function App() {
  const active = useHashTab()
  const View = TAB_VIEWS[active]

  useEffect(() => {
    document.title = `${TABS.find((tab) => tab.id === active)!.label} · Paper Trail`
    window.scrollTo(0, 0)
  }, [active])

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 sm:px-6 sm:pt-4 sm:pb-12">
      <TabBar active={active} />
      <main className="pt-6 sm:pt-8">
        <View />
      </main>
    </div>
  )
}
