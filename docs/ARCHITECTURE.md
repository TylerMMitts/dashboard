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
  index.css              design tokens, paper grain, .sketch frame, tab bar styles
  app/
    App.tsx              layout; TAB_VIEWS maps tab id → component
    tabs.ts              TABS list, TabId type, tabFromHash()
    tabs.test.ts
    useHashTab.ts        active tab, read from the URL hash
    TabBar.tsx
  tabs/                  one entry component per tab (only DashboardTab has a layout so far)
  ui/                    shared presentational pieces
    SketchCard.tsx       sheet of paper with a wobbly outline
    TabIcon.tsx          hand-drawn line icons
    ShopSketch.tsx       static dashboard illustration, not the game
    NotBuiltYet.tsx      placeholder for unbuilt tabs
```

Planned folders: `src/events/` (bus), `src/db/` (Dexie), `src/calendar/`, `src/notes/`, `src/claude/`, `src/grad/`,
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

## State management (Planned, step 2+)

Zustand stores, one per domain (calendar, notes, game…). Dexie is the durable copy: stores load from it at startup and
write through to it.

## Event bus (Planned, step 2)

A small typed emitter in `src/events/`, and the only link between dashboard and game.

```
calendar → emit('task:completed', { taskId, occurrenceDate, title, source }) → game bridge → sticky note
```

- The game's listener starts in `main.tsx`, not in the Game tab, because the tab is usually unmounted.
- `taskId + occurrenceDate` identifies one completion. The game keeps a saved ledger of rewarded keys, so unticking and
  re-ticking can't farm notes, and each occurrence of a repeating task can still earn one.

## Persistence schema (Planned, step 2+)

Nothing is stored yet. Plan: one Dexie database with versioned migrations; tables are added by the step that needs them.

| Table | Step | Holds |
|---|---|---|
| `events`, `completions` | 2 | calendar items with recurrence rules; completions keyed by `taskId + occurrenceDate` |
| `notes`, `folders`, `settings` | 3 | notes with their `style`; folders with an optional default style; app defaults |
| `game` | 4 | saved game and rewarded-completion ledger |
| `claudeItems` | 11 | manual projects, links and inbox items |
| `papers` | 12 | paper metadata, notes, and PDF blobs |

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
