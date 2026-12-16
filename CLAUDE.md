# Paper Trail: project orientation

A local-first, multi-tab dashboard (Dashboard, Calendar, Unfinished, Notes, Claude, Grad School, Jobs, Game) for desktop and tablet, drawn
like an old stick-figure Flash game on off-white paper. Finishing real tasks in the dashboard drops sticky notes into
"The Paper Trail", an isometric game where Milo collects them to run a paper shop. React + TypeScript + Vite + Tailwind;
no backend, all data stays in the browser. Built copies install as an offline app (`src/app/offline.ts`).

## Current state

- **Current step:** All 14 steps are done (step 14: touch/responsive pass, pinch zoom in the designer, README). Waiting
  for the user's review and a first real Canvas sync.
- **Next step:** The app is live on Vercel. Push the any-school pass-through, try a real Canvas sync, install on the
  tablets (STATUS → Next).
- The 14-step build plan is in [docs/SPEC.md](docs/SPEC.md) under "BUILD PLAN".

## Run / build / test

```
npm install
npm run dev      # http://localhost:5173
npm run check    # lint + tests + typecheck + builds (app, Worker, Vercel function); run before every commit
```

Single scripts: `npm run lint`, `npm test`, `npm run build`, `npm run preview`. Needs Node 20.19+ or 22.12+.

## Context docs (each fact lives in exactly one)

| Doc | Read it for |
|---|---|
| [docs/STATUS.md](docs/STATUS.md) | Task board: where to resume, stubs, open questions |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Why things are the way they are (append-only) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | File map, state, event bus, persistence, note-style schema, isometric layers |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Game rules as actually implemented |
| [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) | Canvas / Claude / PDFs: live vs. stubbed |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | What changed each session |
| [docs/SPEC.md](docs/SPEC.md) | The user's original brief, verbatim. Do not edit |

## Session protocol

**Start:** read this file → STATUS → latest DECISIONS. Tell the user what you think the current and next steps are; if
anything is ambiguous, wait for confirmation before writing code.

**End, before reporting back:** update STATUS; append to DECISIONS if a real choice was made; update "Current state"
above; update ARCHITECTURE / GAME_DESIGN / INTEGRATIONS if affected; add 2–5 bullets to CHANGELOG. Stubs go in both
STATUS and INTEGRATIONS. Keep this file under 150 lines.

## Rules that are easy to break

- **Game and dashboard code never import each other.** They talk only through the event bus (ARCHITECTURE → Event bus).
  Files in `src/tabs/` may use both.
- **No real-time deadlines in the game.** Story beats fire only on specific purchases.
- **Anything in the game that earns coins must use up notes,** so real tasks stay the only fuel.
- **No invented data.** Unbuilt features say they're unbuilt (`src/ui/NotBuiltYet.tsx`).
- **No Co-Authored-By lines in commit messages** (the user's request).
- **Add a dependency only when the step that needs it starts,** with its justification in DECISIONS.

## Gotchas

- "Milo" is only the working name of the main character. The player picks the real one, so text on screen must use
  `heroName(save)` from `src/game/logic/hero.ts`, and no pronouns.
- The user keeps real data at `localhost:5173`. Test at `http://app.localhost:5173`, which has its own separate storage.
- TypeScript is pinned to 6.0.x: `typescript-eslint` doesn't support 7 yet (peer range `<6.1.0`).
- The dev server uses `strictPort` 5173 on purpose. IndexedDB is per-origin, so a different port would look like lost data.
- The grain overlay is `body::after` at `z-index: 100` with `pointer-events: none`. Dialogs belong below 100.
- Stop the dev server before rewriting many files: an open page can load half-written code and upgrade real data with it.
- Don't use `crypto.randomUUID()`; use `src/db/newId.ts`. It doesn't exist when a tablet opens the app over plain http.
- Days are `"YYYY-MM-DD"` strings. Never call `new Date("YYYY-MM-DD")`, which is UTC; use `parseDay`.
- If the dev page goes blank with "does not provide an export named…", restart `npm run dev`. Vite can cache a file it
  read while it was being written.
- FullCalendar is v7: plugins come from `@fullcalendar/react/…` subpaths. Don't install v6's separate packages.
- Our control classes (`.btn`, `.chip`, `.field`…) are in `@layer components` so Tailwind classes can override them. CSS
  outside a layer beats every Tailwind utility; only calendar and note-paper styles should be there.
- The offline copy exists only in builds. Test it with the `built-copy` launch entry (`http://app.localhost:4173`), and
  unregister it there afterwards; never install one on the user's `localhost:5173`.
- `.sketch` uses `::before` for its second outline, so don't put another `::before` on the same element.
