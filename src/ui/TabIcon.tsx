import type { TabId } from '../app/tabs'

/** Hand-wobbled line icons, drawn on a 24×24 grid. */
const PATHS: Record<TabId, string> = {
  dashboard: 'M3.2 11.6 12.3 3.8l8.6 7.4M5.6 10.2l.3 10 12.4-.3-.2-9.8M10 20l.2-5.6 3.9-.1.1 5.6',
  calendar: 'M3.8 6.2l16.5-.4.2 14.2-16.4.3zM4 10.4l16.2-.3M8.2 3.4l.1 4.3M15.9 3.2v4.4M8 14.2l2.4 2.5 5-4.4',
  unfinished:
    'M12.1 3.6c5 .1 8.5 3.7 8.3 8.6-.2 4.800-3.900 8.200-8.600 8-4.700-.1-8.200-3.700-8-8.400.1-4.700 3.700-8.200 8.300-8.200zM12 7.400l.2 5 3.400 2.100',
  notes: 'M5.2 3.6l9.6-.2 4.3 4.5-.2 12.5-13.5.2zM14.7 3.6l.1 4.5 4.2-.1M8.3 12.2l7.3-.2M8.4 15.9l5.4-.1',
  claude: 'M4 5.2l16.2-.4.1 11.2-8.8.3-4.4 4 .1-4-3.1.1zM8 9.3l8.2-.2M8.1 12.5l5-.1',
  grad: 'M2.4 9.2 12 4.6l9.7 4.3L12.2 14zM6.4 11.4l.2 5.1c3 2.4 8 2.3 11-.2l-.1-5.2M21.5 9.2l.1 6.2',
  jobs: 'M4 8.2l16.1-.3.2 11.6-16.2.3zM9 8l-.1-2.6c0-1 .6-1.6 1.6-1.6l3.2-.1c1 0 1.6.6 1.6 1.6l.1 2.6M4.200 13.1c5.200 1.900 10.700 1.900 16-.2M11.200 12.800l1.800-.1',
  game: 'M2.8 12.4 21.4 3.6l-5.6 16.8-4.7-6.6zM21.2 3.8 11 13.7M11.1 13.9l-.4 5.4 2.6-2.5',
}

export function TabIcon({ id }: { id: TabId }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[id]} />
    </svg>
  )
}
