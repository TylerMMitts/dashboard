# Original spec (verbatim)

> The brief exactly as the user gave it on 2026-12-14. Do not edit it. Later requirement changes go in
> DECISIONS.md and CHANGELOG.md and win over this file. What is actually built: STATUS.md.

---

I want you to build a multi-tab dashboard web app that works on desktop and tablet (responsive, touch-friendly). It should be a single project I can run locally and eventually deploy. Please scaffold the whole project, set up the tooling, and start implementing.

## CLAUDE CONTEXT OPTIMIZATION (READ FIRST — IMPORTANT)
This project will span many sessions. You must maintain a set of context documents in the repo so that any future Claude session (with no memory of this one) can pick up instantly. Create and maintain these files from the very first commit:

- `CLAUDE.md` — the top-level orientation file. Keep it SHORT (under ~150 lines). It must contain:
  - One-paragraph project summary
  - How to run / build / test
  - The current build step and what's next
  - Pointers to the other context docs below
  - Any non-obvious gotchas discovered so far

- `docs/ARCHITECTURE.md` — living architecture doc: file/folder map, data flow, event bus design, isometric layer order, state management approach, persistence schema, and the note-style schema (all customizable note properties and their defaults) so future sessions extend it consistently. Update whenever structure changes.

- `docs/DECISIONS.md` — append-only decision log. Format each entry as: `## YYYY-MM-DD — <decision>` followed by Context / Decision / Consequences. Record every non-trivial choice (library picks, rendering approach, data model, tradeoffs). Never rewrite past entries; supersede them with a new entry that references the old one.

- `docs/STATUS.md` — the running task board. Sections: `Done`, `In Progress`, `Next`, `Blocked`, `Stubbed / Follow-ups`. Update at the end of every session. This is how a fresh session knows exactly where to resume.

- `docs/GAME_DESIGN.md` — the game spec as actually implemented (not just as originally requested). Story acts, upgrade gates, plane tree, employee types, endless mode, economy numbers. Update when game logic changes.

- `docs/INTEGRATIONS.md` — live vs. stubbed status for Canvas, Claude hub, Grad School PDFs. What API access would be needed to make each stub real. Update when any integration changes.

- `docs/CHANGELOG.md` — short reverse-chronological list of what changed each session (2–5 bullets per session, dated).

Behavioral rules for these docs:
1. **Update at the end of every work session**, before you report back. Treat it as part of the task, not optional.
2. **Keep `CLAUDE.md` lean.** If it's growing, push detail into the other docs and leave a pointer.
3. **Never duplicate** the same info in two docs — pick one home and link to it.
4. **Write for a fresh reader.** Assume the next session has zero context. "We decided X because Y" beats "X is done."
5. **When you finish a build step**, move it to `Done` in STATUS.md, add a DECISIONS.md entry if you made a real choice, and update CLAUDE.md's "current step / next step" lines.
6. **When you stub something**, log it in STATUS.md under `Stubbed / Follow-ups` AND in INTEGRATIONS.md with what real implementation would need.
7. If the user changes requirements mid-project, update the relevant doc immediately and note the change in CHANGELOG.md.

At the start of any session where you're continuing work, read `CLAUDE.md` → `docs/STATUS.md` → `docs/DECISIONS.md` (most recent entries) before doing anything else, and confirm your understanding of "what's next" before writing code.

## TECH STACK
- React + TypeScript + Vite
- Tailwind CSS for styling
- Zustand (or similar) for state
- IndexedDB (via Dexie) or localStorage for persistence — prefer IndexedDB for notes/papers
- Framer Motion for game animations
- A calendar library (recommend one supporting month/week/day views)
- Canvas API or SVG for the isometric game scene (recommend whichever is simpler to maintain)
- Keep dependencies minimal and justify each one — record the justification in DECISIONS.md

## VISUAL AESTHETIC (entire app)
- Background is NOT pure white — use soft off-white like #F7F5F0 or #F4F1EA
- Add a subtle paper grain/noise texture overlay (CSS-generated SVG noise or base64 texture)
- Overall: sketchy, hand-drawn, stick-figure-game energy (old Flash stick figure games, Don't Starve, Samorost)
- Most UI is black/dark-gray linework on off-white
- Accent colors only in the game world (buildings, decorations, colored sticky notes) and sparingly in UI
- Hand-drawn / slightly wobbly borders where feasible

## APP STRUCTURE — TABS
1. **Dashboard** — overview/home: quick stats, today's tasks, miniature game preview
2. **Calendar** — month/week/day views, recurring events by day-of-week, task completion checkboxes (week & day views), Canvas LMS assignment sync
3. **Notes** — folders, text notes, search, all local, with full per-note appearance customization (see below)
4. **Claude** — Claude hub (see Claude Integration below)
5. **Grad School** — research paper organizer: import PDFs, annotate, tag, folder-organize like Notes
6. **Game** — full game view

Tab bar should be sketch-styled and touch-friendly.

## CALENDAR
- Month / Week / Day views with toggle
- Recurring events ("every Monday", "every Tue/Thu"), editable/deletable
- Week and Day views have completion checkboxes per event/task
- On completion → emit event that the Game tab listens to (spawns a sticky note in game world)
- Canvas LMS: user enters Canvas base URL + API token (stored locally only), fetch upcoming assignments, show as distinct "Canvas" event type. Manual sync button + error handling. No hardcoded credentials.

## NOTES
- Create/edit/delete notes
- Folders (one level of nesting fine)
- Search across notes
- Persisted in IndexedDB

### Note appearance — fully customizable per note
Each note should feel like a real piece of paper the user can style however they want. Every one of these is a per-note setting the user can change, and the settings should be saved with the note:

- **Paper background**: solid color picker (default off-white/cream), plus optional paper styles — lined, grid/dot-grid, blank, or a subtle grain texture. Presets for common looks (e.g., "Classic Lined", "Graph Paper", "Sticky Note Yellow", "Night Mode Dark") that fill in the settings but stay editable afterward.
- **Writing color**: text color picker, independent of paper color.
- **Font**: a small set of handwriting-ish / notebook fonts (include at least one handwriting font, one serif, one sans, one monospace). Let the user pick.
- **Font size** and **line height**: adjustable, with sensible defaults.
- **Paper size / margins**: comfortable default page width with generous margins; optional narrow/wide toggle.
- **Accent color**: for highlights, headings, or a header bar if the user wants one.
- **Optional extras** (nice-to-have, don't block on these): ruled-line color, page shadow/edge styling, a title style separate from body text.

Implementation notes:
- Store the style object on each note in IndexedDB (e.g. `note.style = { paperColor, paperStyle, textColor, font, fontSize, lineHeight, accentColor, ... }`), so styles travel with the note.
- Provide a clean "Style" panel/popover per note; changes preview live.
- Also offer **folder-level defaults** or a "new note default style" setting so the user doesn't have to restyle every note — but any note can always override its defaults.
- Keep the pickers and UI sketch-styled to match the rest of the app, and make sure the text is always readable (warn or auto-adjust if text color and paper color are too close in contrast).
- Use CSS variables or inline styles driven by the style object rather than hardcoding, so adding new style properties later is easy. Record the note-style schema in `docs/ARCHITECTURE.md`.

## GRAD SCHOOL
- Upload PDFs of papers (store file or local reference)
- Annotate: highlight or margin comments at minimum; free-form summary/notes per paper
- Folders + tags, same model as Notes
- Paper list view: title, authors, tags, reading status (unread/reading/done)
- Keep PDF rendering simple — react-pdf if feasible; otherwise metadata + notes + external viewer link, mark PDF annotation as follow-up

## CLAUDE INTEGRATION
- View listing Claude projects/chats (if no official endpoint exists for listing chats, build a manual/local version where user adds projects and pastes chat links/snippets; mark true sync as follow-up)
- "Send to Dashboard" button that turns a pasted snippet/note into a calendar task
- Drag-and-drop: a "Claude inbox" panel where items (e.g., job listings) can be dragged onto calendar or task list to become tasks
- Document live vs. stubbed clearly in README and INTEGRATIONS.md

## GAME — "The Paper Trail"

### World / Visuals
- Isometric view, off-white background with grain
- Mostly black-and-white sketch linework; color appears on buildings, decorations, colored sticky notes (via story unlocks)
- Main character: **Milo**, simple stick figure with a face
- Small shop/home base that grows over time
- Sticky notes spawn in the world when dashboard tasks are completed

### Core Loop
1. Dashboard task completed → sticky note spawns at a "task spot" in the world
2. Milo walks over, picks up, walks to shop, deposits
3. Deposited notes go into a stockpile; player chooses per note or in bulk:
   - **Recycle** → Paper Coins
   - **Craft into Paper Plane** → delivery missions (higher payout, takes time)
   - **Spend on building/upgrades/decorations**
4. Delivery missions: pick destination, assign a plane, short timer (minutes), collect payout + reputation
5. Shop/upgrades: spend notes + coins on expansion, paint (unlocks color), decorations, plane tiers

### Story Pacing — UPGRADE-GATED, NOT TIME-GATED
CRITICAL: No real-time deadlines anywhere. Story beats trigger only when the player buys specific upgrades. Always show a "Next Milestone" card in the game HUD telling the player what upgrade unlocks the next beat. Player can freely spend time on decorations, paint shop, extra employees, whatever, before triggering the next act.

Suggested gates:
- **Act 1 → 2**: Buy "Plane Workshop" (rival "ZeroPaper Co." moves in across the street)
- **Act 2 → 3**: Buy "Second Counter" or hire first employee (school charity order appears)
- **Act 3 → 4**: Buy "Paint Shop" (town Paper Festival)
- **Act 4 → Endless**: Buy "Factory Floor" (rival concedes; endless mode opens)

### Story Mode (Acts)
Deliver in short increments — 1–2 lines of dialogue pop-up when Milo returns to the shop after a deposit or delivery. Skippable, never blocks the dashboard.

- **Act 1 — The Empty Shop**: recycle first notes → buy "OPEN" sign → first customer (paper crane delivery)
- **Act 2 — The Rival**: ZeroPaper Co. opens; unlocks plane upgrades
- **Act 3 — The Big Order**: school charity order (50 planes); unlocks paint shop + shop expansion
- **Act 4 — The Paper Festival**: festival, rival shuts down, story concludes
- **Act 5 — Endless**: see Endless Mode below

### Endless Mode
- Daily delivery board (3 random destinations/day, varied payouts)
- Seasonal/limited-time events
- "Milo's Museum" wall of completed milestones as paper dioramas
- Reputation → VIP customers
- Cozy idle: notes accumulate if you don't play; collect on return
- Story journal to re-read completed beats

### Employees (Automation)
"Hiring board" inside the shop. Each employee is a stick figure with one job and toggleable behavior:
- **Runner** — auto-picks up sticky notes from the world
- **Folder** — auto-recycles a fraction of notes into coins
- **Plane Maker** — auto-crafts planes from stockpile
- **Pilot** — auto-runs delivery missions
- **Painter** — slowly paints/decorates buildings (cosmetic)

Employees cost coins to hire + a per-day wage in notes or coins (real economic tradeoff). Late-game becomes managing a small paper empire.

### Seamless Interior View (Pokémon-style, NO scene cuts)
- One continuous isometric world scene
- Each building has a **roof layer** and a **cutaway wall layer** (camera-facing side)
- When Milo enters the door tile, roof + cutaway wall smoothly fade to opacity 0, revealing the always-rendered interior floor/walls/furniture underneath
- Camera does NOT cut: smoothly pans to keep Milo centered and pulls back slightly when indoors so you still see the street
- Camera follows Milo in general (smooth lerp); door tiles are the only interior trigger
- Exiting reverses the fade
- Implement with SVG or Canvas 2D — recommend whichever is cleaner; document layer order in ARCHITECTURE.md

### Paper Plane Progression Tree
| Tier | Plane | Unlock / Craft | Special |
|---|---|---|---|
| 1 | Classic Dart | Hand-folded | Basic, slow |
| 2 | Glider | Hand-fold + weight | Longer range |
| 3 | Waxed Courier | Wax Vat building | Faster, rain-proof |
| 4 | Twin-Fold | Folding Jig | Carries 2 packages |
| 5 | Origami Jet | Automated Folder + special paper | Fast + long range |
| 6 | Paper Blimp | Hangar + Factory parts | Bulk cargo |

Parts automation (factory layer):
- Each tier needs 2–3 parts (wings, frame, cargo hold)
- Early: hand-craft parts
- Mid: buy **Part Stations** (one per part type) fed by employees
- Late: **Factory Floor** with conveyor lines: notes → parts → assembled planes → dispatch
- Late game is a tiny paper-plane factory. Unlockable only after Act 4 ends.

### Persistence
- Game state (stockpile, coins, planes, upgrades, employees, story progress, museum) in IndexedDB
- Dashboard task completions are the ONLY source of sticky notes — the game is fueled by real productivity, not clicking inside the game
- Small daily bonus note for opening the app so it isn't dead on quiet days

## BUILD PLAN
1. Scaffold Vite + React + TS + Tailwind; sketch aesthetic shell (background, grain, tab bar); **initialize all context docs (`CLAUDE.md`, `docs/*`)**
2. Calendar (month/week/day, recurring events, checkboxes) + event bus for "task completed"
3. Notes tab — including the full per-note appearance customization system (paper background/style, writing color, font, font size, line height, accent color; style saved per note; folder/default styles)
4. Game tab: isometric scene, Milo, camera follow, sticky note spawn + walk/pickup/deposit animation, stockpile, recycle/craft/build loop
5. Wire dashboard task completion → game sticky note spawn
6. Story state machine (Acts 1–5) with upgrade-gated triggers and "Next Milestone" HUD card; short dialogue pop-ups
7. Seamless building interiors (roof + cutaway fade, smooth camera pan)
8. Employees / hiring board with behavior toggles
9. Paper plane tree + parts + Part Stations + Factory Floor
10. Endless mode: daily delivery board, museum, idle bonus
11. Claude tab (manual/local version + drag-and-drop inbox → task; stubs for true sync)
12. Grad School tab (paper list, folders/tags, notes; PDF viewer if feasible)
13. Canvas sync (user URL + token, fetch assignments, show on calendar)
14. Polish: responsive/touch tuning, README

## DELIVERABLES
- Working local dev setup (`npm run dev`)
- All context docs (`CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/STATUS.md`, `docs/GAME_DESIGN.md`, `docs/INTEGRATIONS.md`, `docs/CHANGELOG.md`) kept current every session
- README covering setup, live vs. stubbed features, Canvas configuration, and isometric layer/camera architecture
- Clean commented code with game logic separated from dashboard logic (event bus obvious)
- Prioritize tabs 1–4 and the core game loop end-to-end before integrations

## SESSION PROTOCOL
At the start of each session:
1. Read `CLAUDE.md`, then `docs/STATUS.md`, then the most recent entries in `docs/DECISIONS.md`
2. State back what you understand the current step and next step to be, and wait for confirmation if anything is ambiguous
3. Then proceed with the current step

At the end of each session (before reporting back):
1. Update `docs/STATUS.md` (move finished items to Done, set Next)
2. Append any new entries to `docs/DECISIONS.md`
3. Update `CLAUDE.md`'s "current step / next step" lines if they changed
4. Update `docs/ARCHITECTURE.md`, `docs/GAME_DESIGN.md`, `docs/INTEGRATIONS.md` if relevant
5. Add 2–5 bullets to `docs/CHANGELOG.md` for this session

Start by scaffolding the project and building step 1 (including initializing all the context docs with honest "empty / not yet implemented" placeholders where nothing is built yet). Show me the file structure and the running app before moving to step 2.
