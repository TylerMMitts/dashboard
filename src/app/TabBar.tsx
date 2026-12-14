import { useToday, useUnfinished } from '../calendar/useCalendar'
import { TabIcon } from '../ui/TabIcon'
import { TABS, type TabId } from './tabs'

export function TabBar({ active }: { active: TabId }) {
  const unfinished = useUnfinished(useToday())?.length ?? 0

  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((tab) => (
        <a
          key={tab.id}
          className="tab"
          href={`#/${tab.id}`}
          aria-label={tab.id === 'unfinished' && unfinished > 0 ? `${tab.label} (${unfinished})` : tab.label}
          aria-current={tab.id === active ? 'page' : undefined}
        >
          <TabIcon id={tab.id} />
          {tab.id === 'unfinished' && unfinished > 0 && <span className="tab-badge">{unfinished}</span>}
          <span className="hidden sm:inline">{tab.label}</span>
          <span className="sm:hidden">{tab.short}</span>
        </a>
      ))}
    </nav>
  )
}
