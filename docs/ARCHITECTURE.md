# Architecture

Sections are marked **Built** or **Planned**. Planned sections are the intended design, not existing code; correct them
when the code lands.

## File map (Built)

```
index.html               page shell, title, favicon
vite.config.ts           Vite + Tailwind + Vitest config
eslint.config.js         lint rules
src/
  main.tsx               entry: fonts, CSS, starts the game bridge, mounts <App>
  index.css              design tokens, grain, .sketch, tab bar, controls, calendar theme
  app/
    App.tsx              layout; TAB_VIEWS maps tab id → component; Calendar, Notes and Game are lazy-loaded
    tabs.ts              TABS list, TabId type, tabFromHash(), pathFromHash()
    useHashTab.ts        active tab and the path after it, read from the URL hash
    TabBar.tsx           tabs, with a count on Unfinished
    offline.ts           registers sw.js in built copies, asks to keep storage, the new-version notice
    DeviceCard.tsx       the Dashboard's backup card
  events/bus.ts          typed event bus (see below)
  db/
    db.ts                the Dexie database and its schema versions
    newId.ts             random ids
    backup.ts            one-file backups: every table but canvas, PDFs as base64; restore in one transaction
  calendar/
    types.ts             CalendarItem, Repeat, Completion, Occurrence
    dates.ts             day/time string helpers
    recurrence.ts        pure logic: repeat patterns, occurrences, keys, descriptions
    repo.ts              EVERY calendar write; emits task:completed and day:cleared
    useCalendar.ts       live read hooks: useOccurrences, useUnfinished, useTrash, useDoneCounts, useToday
    EventEditor.tsx      create / edit / delete dialog
    DoneCheckbox.tsx     tick box for one occurrence
    TodayTasks.tsx       the Dashboard's checklist
  claude/
    types.ts             ClaudeProject, ClaudeChat, InboxItem (one table, told apart by `kind`)
    repo.ts              EVERY Claude hub write; safeUrl(), readSnippet(), sendToCalendar()
    useClaude.ts         live read hooks
    InboxTray.tsx        draggable inbox: FullCalendar's Draggable on the Calendar, its own pointer drag elsewhere
    SendForm.tsx         day and time picker for sending to the calendar
  canvas/
    types.ts             CanvasSettings, SyncReport, the Canvas fields we read
    proxy.ts             the pass-through's rules (run by vite.config.ts on the dev and preview servers)
    api.ts               reads Canvas lists through the pass-through, page by page; CanvasError messages
    feed.ts              reads a Canvas calendar feed (iCalendar) into the same assignment shape
    sync.ts              pure: what to add, update and tick
    repo.ts              connect (checks the token first), forget, syncCanvas()
    useCanvas.ts         live read hook
    CanvasPanel.tsx      the Calendar tab's Canvas card and Sync button
  canvas/vercel.ts       the pass-through as a Vercel function (built into api/canvas-proxy.js; vercel.json routes to it)
  jobs/
    types.ts             JobApplication, STATUSES
    repo.ts              EVERY job write; status history, sorting
    useJobs.ts           live read hook
  papers/
    types.ts             Paper, Highlight, PaperFolder, PaperFile
    repo.ts              EVERY Grad School write; PDF check, tags, search, folders, highlights
    usePapers.ts         live read hooks (the file is read only for the open paper)
    PaperBrowser.tsx     folder cards, filters by status and tag, paper list, PDF drop
    PaperPage.tsx        one paper: details, summary, viewer tools, margin notes
    PdfViewer.tsx        pdf.js pages drawn near the screen, highlight boxes, drawing new ones
  notes/
    types.ts             Note, Folder, Setting
    style.ts             NoteStyle schema, defaults, presets, fonts, styleVars(), contrast checks
    repo.ts              EVERY note, ink and folder write; default-style lookup
    search.ts            word search and list snippets
    useNotes.ts          live read hooks
    ink.ts               pen strokes: data format, drawing, eraser hit test
    penSettings.ts       pen tool, color and size, kept in localStorage
    NotesBrowser.tsx     folder cards, note previews, search, folder actions
    NotePreview.tsx      miniature of a real page
    PageFrame.tsx        scales a page laid out at a fixed width
    InkLayer.tsx         pen, finger and mouse drawing; palm rejection
    PenTools.tsx         pen toolbar
    FontOptions.tsx      grouped font choices
    NoteEditor.tsx       one open note: keyboard/handwriting, undo, autosave, delete
    NotePaper.tsx        the styled page, and the textarea that grows with its text
    StylePanel.tsx       every style control
  game/
    logic/               pure rules, no React or storage
      catalog.ts         palette; every price and payout for planes, orders and buildings
      items.ts           everything that can be placed: prices, placement rules, wallpaper, paint
      types.ts           GameSave, Plane, Flight, Order, Reward
      rules.ts           save in, new save out: notes and purchases
      planes.ts          the same for planes, flights and orders
      story.ts           scenes, acts, and which purchase comes next
      migrate.ts         converts version 3 and 4 saves
      hero.ts            the main character's name, chosen by the player
      world.ts           map, buildings and doors, the folding table, note spots, pathfinding
      walker.ts          walking along a path; shared by Milo and the staff
      milo.ts            Milo's errands: fetching notes, walking to the folding table
      staff.ts           employees: jobs, wages, settings, and the painter's colors
      factory.ts         part stations and factory lines
      endless.ts         today's delivery board, VIPs, welcome back
      museum.ts          milestones and the days they were reached
      letters.ts         achievements, their letters, the user's quotes, the pinned one
      events.ts          seasonal events and their items
    save.ts              EVERY game read and write; pays each reward once
    bridge.ts            turns bus events into notes and bonuses
    staffClock.ts        has the employees work every 2 seconds while the app is visible
    scene/iso.ts         tile ↔ pixel math, hand-drawn lines
    scene/World.tsx      draws the whole world in order; shared by the three scenes below
    scene/Scene.tsx      live scene (camera, animation loop) and the Dashboard's still one
    scene/DesignScene.tsx design mode: dragging, tapping, panning, pinch and Ctrl+scroll zoom, arrow keys
    scene/crew.ts        where employees walk (for show only)
    scene/order.ts       back-to-front drawing order
    scene/shapes.tsx     boxes, drums, faces and lines in tile space
    scene/buildings.tsx  inside and shell of each building
    scene/items.tsx      one drawing per item
    scene/PlaneDrawing.tsx a plane drawn from its upgrade levels
    scene/patterns.tsx   wallpapers and floors
    scene/art.tsx        ground, Milo, employees, sticky notes
    NameHero.tsx         first screen: name the main character
    Design.tsx           design mode screen: catalog, chosen item, wallpaper, paint
    Controls.tsx         color swatches and name field
    Panel.tsx            side panel: stockpile and build list
    Deliveries.tsx       flights, orders and destinations
    PlaneCards.tsx       planes: upgrade tracks and looks
    Staff.tsx            hiring board and employee settings
    Museum.tsx           museum letters, dioramas and the story journal
    Letter.tsx           a museum letter's stationery (also pinned on the Dashboard)
    Factory.tsx          Stations (workbench window) and Lines (Factory Floor window)
    StoryCards.tsx       "Next milestone" and the dialogue
    text.ts              wording helpers
  tabs/                  one entry component per tab; CalendarTab.tsx wraps FullCalendar
  ui/                    shared presentational pieces
    SketchCard.tsx       sheet of paper with a wobbly outline
    TabIcon.tsx          hand-drawn line icons
    NotBuiltYet.tsx      placeholder for unbuilt tabs
```

Tests sit beside the code as `*.test.ts`. Storage tests, including the v1 → v2 migration, run
against `fake-indexeddb`.

Grad School code is in `src/papers/`.

`src/game/` and the dashboard folders (`calendar/`, `notes/`) never import each other. `src/tabs/` may use both, which is how
the Dashboard shows the shop and the bonus message.

## Navigation (Built)

The URL hash (`#/notes`) is the only source of truth for the active tab. A path may follow it: `#/notes/folder/<id>`
opens a folder and `#/notes/<id>` a note. Only the active tab is mounted, so a tab must not keep state that matters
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
- Milo's position and trip are a plain `Milo` object owned by the Game tab, never saved. No store library is needed.

## Event bus (Built)

`src/events/bus.ts` is the only link between dashboard and game. Add event types to `AppEvents`.

```
DoneCheckbox → repo.setDone() → saved to IndexedDB → emit('task:completed') → game/bridge → sticky note
                                                     → emit('day:cleared')    → game/bridge → coins
```

- `task:completed` payload: `key`, `taskId`, `occurrenceDate` (scheduled day), `title`, `source`, `completedAt`.
- Emitted once per new tick, after it's stored. Unticking emits nothing; **re-ticking emits again with the same `key`**.
- `day:cleared` (`date`) follows a tick that leaves nothing planned for today unticked. It can repeat on the same day.
- So every payout goes through `payOnce` in `game/save.ts`, which records its key in `rewards` in the same transaction.
  Bonus keys are `day|YYYY-MM-DD`.
- Delivery is in-memory, so an event is lost if the app closes at that instant. Accepted: the window is milliseconds.
- The game's listener starts in `main.tsx`, because the Game tab is usually unmounted.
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

One Dexie database, `paper-trail`. Add tables with a new `version(n)` block in `src/db/db.ts`. Backups record the version
and restore rows as they are, so a version that changes existing rows' shape must also convert older backups in
`restoreBackup` (`src/db/backup.ts`). Kept outside the database, per device: the last backup time and the Canvas Worker
setting (localStorage).

**Offline copy:** `vite.config.ts` writes `dist/sw.js` with every built file's name. It caches them all on install, serves
them cache-first (`ignoreVary`), sends every page load to `index.html`, and never touches `/canvas-proxy` or other sites. A
new build waits until the user presses "Switch now". `npm run dev` never registers it.

| Table | Status | Holds |
|---|---|---|
| `items` | Built, v1; `repeat` and `trashedAt` in v2 | `CalendarItem`: title, details, date, startTime, endTime, repeat, until, skipped, source, trashedAt, createdAt; `canvas` (key, course, url, dueTime, autoDone) on items from Canvas, no version needed |
| `completions` | Built, v1 | one row per ticked occurrence: key, itemId, date, completedAt |
| `notes` | Built, v2 | id, title, body (plain text), folderId, style, createdAt, updatedAt |
| `folders` | Built, v2 | id, name, parentId (one level of nesting), defaultStyle, createdAt |
| `settings` | Built, v2 | key/value rows; so far only `defaultNoteStyle` |
| `ink` | Built, v3 | one row per handwritten note: noteId, layout width, strokes |
| `game` | Built, v3; kept planes and story in v4; placed items and six-part planes in v5 | one row, `save`: the `GameSave` in `game/logic/types.ts` |
| `rewards` | Built, v3 | key and time of every payout, so nothing pays twice |
| `claudeItems` | Built, v6 | projects, saved chats and inbox items, indexed by `kind`. Links are stored only if http(s) |
| `papers` | Built, v7 | `Paper`: title, authors, year, tags, status, folderId, summary, url, file info, highlights (page + rect in fractions) |
| `paperFolders` | Built, v7 | id, name, parentId (one level, like Notes) |
| `jobs` | Built, v9 | id, company, role, url, status (indexed), appliedOn, notes, status history |
| `canvas` | Built, v8 | one row, `settings`: mode (token or feed), Canvas origin, token or feed path, last sync time and report |
| `paperFiles` | Built, v7 | paperId and the PDF `Blob`; apart so lists never load files |

**Inbox drops:** an element with `data-inbox-drop="YYYY-MM-DD"` accepts inbox items dragged from an `InboxTray` in `own` mode
(the Dashboard's task list uses it). The calendar folder doesn't know about the Claude hub; `claude/` may use the calendar's repo.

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
| `font` | any `FontId` in `style.ts`: notebook fonts, or common ones such as Arial and Times New Roman | `patrick` |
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
the page is hidden. Two browser tabs editing the same note: the last save wins. Undo and redo cover handwriting
only, while the note stays open.

**Handwriting**

- A stroke is tool, color, size and a flat `x, y, pressure` list. `perfect-freehand` turns it into an SVG shape.
- Ink must stay on the words and lines it was drawn over. So once a note has ink, its page is always laid out at the width
  it was first drawn at (`ink.width`) and scaled to fit the screen by `PageFrame`. Don't reflow it.
- Pen and mouse always draw. Fingers draw until a real pen is seen, then they scroll, and touches just after the pen are
  ignored as a resting palm. "Draw with finger" overrides this.
- The layer needs `touch-action: none` to receive pen strokes, so `InkLayer` scrolls for fingers itself.

## Isometric scene and camera (Built)

SVG in one continuous world; walking indoors never changes scene. Logic uses tiles; `scene/iso.ts` converts to pixels.
React draws things that rarely change, while the animation loop in `Scene.tsx` writes the walkers' and the camera's transforms straight
to the DOM every frame. The HUD is HTML outside the SVG.

**Pinned windows:** `Scene` takes a `pinned` prop (a tile spot plus HTML content). It draws an HTML window over the scene,
and the same animation loop moves it each frame to sit above that spot (or above a walking worker) (or below or beside it when there's no room), so it
follows the spot as the camera moves. Tappable things in the world use `Tappable` in `World.tsx` (click or Enter/Space).
The recycling bin, for-sale signs, the workshop's workbench, the hiring board, staff and parked planes (`parkedPlanes()` in `World.tsx` says where each stands) use both; it's the pattern
for moving more side-panel actions into the world.

**Draw order** (`World.tsx`):

1. Ground, flat items outdoors, sticky notes.
2. Standing things, sorted by `drawingOrder`. Each covers a rectangle of tiles, and A goes before B if it ends before B begins on
   either axis. Anything new that stands in the world needs a rectangle that overlaps no other.
3. A building is one standing thing with three layers: **inside** (floor and back walls), **contents** (sorted the same way, with
   whoever is in there), and **shell** (near walls and roof).

A walker's drawing moves between the outdoor list and a building's contents, and React re-renders only when someone crosses half a
tile. The first of the `people` is always Milo: the roofs and the camera follow him alone.

**Interiors:** the shell's opacity is 0 when Milo is in the building or on its doorstep, 0.35 when he's behind it, and 1
otherwise; CSS does the fade. The contents aren't painted while the shell is closed. The camera eases back to 88% indoors. Doors are
the only way through a wall: `makeCanStep` in `world.ts` refuses any other step between inside and outside.

**Adding a building:** give it a rectangle, door and fixtures in `world.ts`, then an inside and a shell in `buildings.tsx`, and map both in
`World.tsx`. `LOTS` and `DOORSTEPS` then keep items off its land, whether it's been bought or not.

## Employees (Built)

`staffClock.ts` starts in `main.tsx` like the bridge, and calls `play(work)` every 2 seconds. `work()` in `logic/staff.ts` lets everyone whose
`nextAt` has passed do one piece of work with the same rules the player uses, and takes the day's wage first. It returns the same save
if nobody did anything, so an idle staff writes nothing. The clock also records museum days (`recordMilestones`). The same call runs the factory lines (`runLines` in `logic/factory.ts`), each
with its own saved `nextAt`; the plane maker runs the part stations as part of the job. `withSpare` hides the player's savings from all of them.

- The scene's `Crew` only acts it out. The runner's work is a saved `claim` on a note, deposited one round later; the figure fetches that
  note in the meantime. If the Game tab is closed, the note still arrives.
- `heroNotes` in `staffClock.ts` holds the notes Milo is fetching, which the runner skips; the Game tab skips the runner's claim. If both
  ever go for one note, `deposit` counts it once.
- Building colors come from `coatColors()`. A new building the player can't paint belongs in `PAINTABLE`, with a pair of colors in each theme.

## Items and the shop's look (Built)

- `save.items`: `{ id, kind, color, turned, at }`. `at` is a floor tile (the corner nearest the back), a position along the left or
  right wall, or `null` when packed away. `save.look` holds paint, wallpaper, floor and the shop's name; `save.styles` the
  patterns bought.
- `whyNot()` decides every placement and returns the reason for the player. The scene uses it for the red highlight and the
  rules use it again when saving, so the two can't disagree.
- **Adding an item:** one line in `ITEMS` (a seasonal one also in `EVENT_ITEMS`) and one drawing in `scene/items.tsx`. Turning mirrors the drawing, which in this projection
  equals swapping x and y. Colors come from the shared `PALETTE`.

**Adding to the save:** put a default in `newGame()`. `save.ts` fills gaps in older saves, so only a changed meaning needs a
database migration.
