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
    App.tsx              layout; TAB_VIEWS maps tab id → component; Calendar and Notes are lazy-loaded
    tabs.ts              TABS list, TabId type, tabFromHash(), paramFromHash()
    useHashTab.ts        active tab and its parameter, read from the URL hash
    TabBar.tsx           tabs, with a count on Unfinished
  events/bus.ts          typed event bus (see below)
  db/
    db.ts                the Dexie database and its schema versions
    newId.ts             random ids
  calendar/
    types.ts             CalendarItem, Repeat, Completion, Occurrence
    dates.ts             day/time string helpers
    recurrence.ts        pure logic: repeat patterns, occurrences, keys, descriptions
    repo.ts              EVERY calendar write; emits task:completed
    useCalendar.ts       live read hooks: useOccurrences, useUnfinished, useTrash, useDoneCounts, useToday
    EventEditor.tsx      create / edit / delete dialog
    DoneCheckbox.tsx     tick box for one occurrence
    TodayTasks.tsx       the Dashboard's checklist
  notes/
    types.ts             Note, Folder, Setting
    style.ts             NoteStyle schema, defaults, presets, fonts, styleVars(), contrast checks
    repo.ts              EVERY note and folder write; default-style lookup
    search.ts            word search and list snippets
    useNotes.ts          live read hooks
    NoteList.tsx         new note, search, folder picker and actions, list
    NoteEditor.tsx       one open note: autosave, folder, delete
    NotePaper.tsx        the styled page, and the textarea that grows with its text
    StylePanel.tsx       every style control
  tabs/                  one entry component per tab; CalendarTab.tsx wraps FullCalendar
  ui/                    shared presentational pieces
    SketchCard.tsx       sheet of paper with a wobbly outline
    TabIcon.tsx          hand-drawn line icons
    ShopSketch.tsx       static dashboard illustration, not the game
    NotBuiltYet.tsx      placeholder for unbuilt tabs
```

Tests sit beside the code as `*.test.ts`. Storage tests, including the v1 → v2 migration, run
against `fake-indexeddb`.

Planned folders: `src/claude/`, `src/grad/`,
`src/game/` (with `logic/` as pure TypeScript and `scene/` as rendering).

## Navigation (Built)

The URL hash (`#/notes`) is the only source of truth for the active tab. One parameter may follow it: `#/notes/<id>` opens
that note. Only the active tab is mounted, so a tab must not keep state that matters
in component state, and background work can't live in a tab.

## Visual system (Built)

- Tokens are in the `@theme` block of `src/index.css`: `paper`, `sheet`, `ink`, `pencil`, `sticky`, plus the fonts
  `hand` (body) and `brush` (headings). Each is also a Tailwind class (`bg-paper`, `font-brush`).
- `.sketch` draws the wobbly double outline using uneven border radii and a `::before` line.
- Below 900px wide, tabs put the icon above the label. Below 640px the bar is fixed to the bottom. Tabs are at least 48px tall at every size.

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

- A repeating item is one `CalendarItem` with a `repeat` rule counted from its `date`: `{ unit: 'day' | 'week' | 'month' |
  'year', every: n }`, plus `weekdays` for weeks and `by` (same date, nth weekday, last weekday) for months. Biweekly is
  `unit: 'week', every: 2`. Weeks start on Sunday. Dates a month lacks fall on its last day. `expand()` turns items into occurrences for the visible range.
  FullCalendar only displays them; it knows nothing about our recurrence.
- **Occurrence key:** `<itemId>|<date>` for repeating items, `<itemId>|once` for one-offs. A one-off therefore keeps its
  tick and its identity when moved to another day.
- Switching an item between one-off and repeating carries its tick across (`updateItem`).
- Edits apply to the whole series. Deleting offers one day (`skipped`), this and later (`until`), or everything,
  which goes to the Trash.
- **Trash:** `trashedAt` is set instead of deleting, so ticks survive a restore. Every read of active items must filter
  `trashedAt === null`. Emptying the Trash deletes items and their ticks for good.
- **Unfinished** = one-offs dated before today, unticked, not trashed. Missed days of repeating items never count.
  Nothing moves to today by itself.
- Only one-offs can be dragged. Items can't cross midnight.

## Persistence schema

One Dexie database, `paper-trail`. Add tables with a new `version(n)` block in `src/db/db.ts`.

| Table | Status | Holds |
|---|---|---|
| `items` | Built, v1; `repeat` and `trashedAt` in v2 | `CalendarItem`: title, details, date, startTime, endTime, repeat, until, skipped, source, trashedAt, createdAt |
| `completions` | Built, v1 | one row per ticked occurrence: key, itemId, date, completedAt |
| `notes` | Built, v2 | id, title, body (plain text), folderId, style, createdAt, updatedAt |
| `folders` | Built, v2 | id, name, parentId (one level of nesting), defaultStyle, createdAt |
| `settings` | Built, v2 | key/value rows; so far only `defaultNoteStyle` |
| `game` | Step 4 | saved game and rewarded-completion ledger |
| `claudeItems` | Step 11 | manual projects, links and inbox items |
| `papers` | Step 12 | paper metadata, notes, and PDF blobs |

## Note-style schema (Built)

Defined in `src/notes/style.ts` and stored on each note as `note.style`.

| Property | Type | Default |
|---|---|---|
| `paperColor` | `#rrggbb` | `#faf8f2` |
| `paperStyle` | `blank · lined · grid · dots · grain` | `lined` |
| `ruleColor` | `#rrggbb`; lines, grid and dots | `#c9d3dc` |
| `textColor` | `#rrggbb` | `#2b2926` |
| `accentColor` | `#rrggbb`; header bar, text selection, list edge | `#e0b93b` |
| `headerBar` | boolean | `false` |
| `font` | `patrick · caveat · brush · serif · sans · mono` | `patrick` |
| `titleFont` | a font, or `null` for same as body | `brush` |
| `fontSize` | px, 14–36 | `20` |
| `lineHeight` | multiplier, 1.2–2.4 | `1.6` |
| `pageWidth` | `narrow · normal · wide` | `normal` |
| `shadow` | boolean | `true` |

- **Adding a property:** extend `NoteStyle` and `DEFAULT_STYLE`, use it in `styleVars()` or `NotePaper`, add a control to
  `StylePanel`, and add a row here. No migration needed: `completeStyle()` fills gaps in older notes.
- **Defaults:** a new note copies the closest one: its folder, the parent folder, the app default, then the built-in. Changing
  a default never restyles existing notes.
- **Presets** fill in colors, paper and fonts only. They keep size, spacing and width.
- **Rendering:** `styleVars()` turns the object into CSS variables read by `.note-paper`. Line height is rounded to whole
  pixels so text and ruled lines stay together.
- **Readability:** contrast under 4.5:1 shows a warning with a one-tap fix.

## Note editing (Built)

`NoteEditor` copies the note into local state, then autosaves 400 ms after the last change and whenever the note closes or
the page is hidden. Two browser tabs editing the same note: the last save wins.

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
