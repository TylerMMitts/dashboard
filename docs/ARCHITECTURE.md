# Architecture

Sections are marked **Built** or **Planned**. Planned sections are the intended design, not existing code; correct them
when the code lands.

## File map (Built)

```
index.html               page shell, title, favicon
vite.config.ts           Vite + Tailwind + Vitest config
eslint.config.js         lint rules
src/
  main.tsx               entry: fonts, CSS, mounts <App>
  index.css              design tokens, grain, .sketch, tab bar, controls, calendar theme
  app/
    App.tsx              layout; TAB_VIEWS maps tab id → component; the Calendar tab is lazy-loaded
    tabs.ts              TABS list, TabId type, tabFromHash()
    useHashTab.ts        active tab, read from the URL hash
    TabBar.tsx
  events/bus.ts          typed event bus (see below)
  db/
    db.ts                the Dexie database and its schema versions
    newId.ts             random ids
  calendar/
    types.ts             CalendarItem, Completion, Occurrence
    dates.ts             day/time string helpers
    recurrence.ts        pure logic: expand items into occurrences, occurrence keys
    repo.ts              EVERY calendar write; emits task:completed
    useCalendar.ts       live read hooks: useOccurrences, useDoneCounts, useToday
    EventEditor.tsx      create / edit / delete dialog
    DoneCheckbox.tsx     tick box for one occurrence
    TodayTasks.tsx       the Dashboard's checklist
  tabs/                  one entry component per tab; CalendarTab.tsx wraps FullCalendar
  ui/                    shared presentational pieces
    SketchCard.tsx       sheet of paper with a wobbly outline
    TabIcon.tsx          hand-drawn line icons
    ShopSketch.tsx       static dashboard illustration, not the game
    NotBuiltYet.tsx      placeholder for unbuilt tabs
```

Tests sit beside the code as `*.test.ts`. `repo.test.ts` runs against `fake-indexeddb`.

Planned folders: `src/notes/`, `src/claude/`, `src/grad/`,
`src/game/` (with `logic/` as pure TypeScript and `scene/` as rendering).

## Navigation (Built)

The URL hash (`#/notes`) is the only source of truth for the active tab. Segments after the tab id are ignored today and
reserved for deep links such as `#/notes/<id>`. Only the active tab is mounted, so a tab must not keep state that matters
in component state, and background work can't live in a tab.

## Visual system (Built)

- Tokens are in the `@theme` block of `src/index.css`: `paper`, `sheet`, `ink`, `pencil`, `sticky`, plus the fonts
  `hand` (body) and `brush` (headings). Each is also a Tailwind class (`bg-paper`, `font-brush`).
- `.sketch` draws the wobbly double outline using uneven border radii and a `::before` line.
- Below 640px wide the tab bar becomes a fixed bottom bar. Tabs are at least 48px tall at every size.

## State management (Built)

IndexedDB is the source of truth for anything that must survive a reload. Components read it through `useLiveQuery` hooks,
which re-render when the data changes, even from another browser tab. There is no second copy in a store.

- Reads: hooks such as `calendar/useCalendar.ts`. Writes: plain async functions such as `calendar/repo.ts`.
- Short-lived UI state is component state. The calendar's last view and date are a module variable, so they survive
  switching tabs but not a reload.
- Zustand is planned for the game's fast-changing runtime state (step 4).

## Event bus (Built, no listeners yet)

`src/events/bus.ts` is the only link between dashboard and game. Add event types to `AppEvents`.

```
DoneCheckbox → repo.setDone() → saved to IndexedDB → emit('task:completed') → [step 5: game bridge → sticky note]
```

- Payload: `key`, `taskId`, `occurrenceDate` (scheduled day), `title`, `source`, `completedAt`.
- Emitted once per new tick, after it's stored. Unticking emits nothing; **re-ticking emits again with the same `key`**.
- So the game must keep a saved ledger of rewarded keys and ignore repeats. Otherwise re-ticking farms notes.
- Delivery is in-memory, so an event is lost if the app closes at that instant. Step 5 should decide whether that needs
  a catch-up pass at startup.
- Start the game's listener in `main.tsx`, not in the Game tab, which is usually unmounted.
- A listener that throws is logged and skipped.

## Calendar model (Built)

- A repeating item is one `CalendarItem` with `weekdays`; `expand()` turns items into occurrences for the visible range.
  FullCalendar only displays them; it knows nothing about our recurrence.
- **Occurrence key:** `<itemId>|<date>` for repeating items, `<itemId>|once` for one-offs. A one-off therefore keeps its
  tick and its identity when moved to another day.
- Switching an item between one-off and repeating carries its tick across (`updateItem`).
- Edits apply to the whole series. Deleting offers one day (`skipped`), this and later (`until`), or everything.
- Only one-offs can be dragged. Items can't cross midnight.

## Persistence schema

One Dexie database, `paper-trail`. Add tables with a new `version(n)` block in `src/db/db.ts`.

| Table | Status | Holds |
|---|---|---|
| `items` | Built, v1 | `CalendarItem`: title, details, date, startTime, endTime, weekdays, until, skipped, source, createdAt |
| `completions` | Built, v1 | one row per ticked occurrence: key, itemId, date, completedAt |
| `notes`, `folders`, `settings` | Step 3 | notes with their `style`; folders with an optional default style; app defaults |
| `game` | Step 4 | saved game and rewarded-completion ledger |
| `claudeItems` | Step 11 | manual projects, links and inbox items |
| `papers` | Step 12 | paper metadata, notes, and PDF blobs |

## Note-style schema (Planned, step 3)

Proposed properties and defaults. Stored on each note as `note.style`.

| Property | Type | Default |
|---|---|---|
| `paperColor` | hex | `#FAF8F2` |
| `paperStyle` | `blank · lined · grid · dots · grain` | `lined` |
| `ruleColor` | hex | `#C9D3DC` |
| `textColor` | hex | `#2B2926` |
| `font` | `handwriting · serif · sans · mono` | `handwriting` |
| `fontSize` | px | `18` |
| `lineHeight` | multiplier | `1.6` |
| `pageWidth` | `narrow · normal · wide` | `normal` |
| `accentColor` | hex | `#E0B93B` |

Planned resolution at note creation: app default → folder default → the note's own copy. Changing a default later doesn't
restyle existing notes. Presets only fill in these fields. Rendering goes through CSS variables built from the object.

## Isometric scene and camera (Planned, steps 4 and 7)

SVG, one continuous world. Layers from back to front:

1. Ground tiles, paths
2. Interior floors
3. Interior back walls
4. Depth-sorted by `x + y`: furniture, sticky notes, characters, props
5. Cutaway (camera-facing) walls: fade to 0 when Milo is inside
6. Roofs: fade to 0 when Milo is inside
7. Speech bubbles, markers
8. HUD, as HTML above the SVG

Known problem to solve in step 7: with several buildings, layers 2–6 must be sorted per building, or a character standing
in front of one building would be drawn behind its wall.

Camera: follows Milo with a smooth lerp, and pulls back slightly when he is indoors. Door tiles are the only trigger.
