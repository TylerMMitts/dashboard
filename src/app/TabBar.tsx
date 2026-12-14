import { TabIcon } from '../ui/TabIcon'
import { TABS, type TabId } from './tabs'

export function TabBar({ active }: { active: TabId }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((tab) => (
        <a
          key={tab.id}
          className="tab"
          href={`#/${tab.id}`}
          aria-label={tab.label}
          aria-current={tab.id === active ? 'page' : undefined}
        >
          <TabIcon id={tab.id} />
          <span className="hidden sm:inline">{tab.label}</span>
          <span className="sm:hidden">{tab.short}</span>
        </a>
      ))}
    </nav>
  )
}
