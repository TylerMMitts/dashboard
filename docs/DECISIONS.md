# Decision log

Append-only. Never rewrite an entry; add a new one that names the entry it replaces.

## 2026-12-14 — Keep the original brief verbatim in docs/SPEC.md

**Context:** Future sessions have no memory of the conversation, and the requested docs cover what is built, not everything
that was asked for.
**Decision:** Store the brief unedited in `docs/SPEC.md`, one file beyond the requested set.
**Consequences:** Other docs link to it instead of repeating it. Later requirement changes are logged here and in the
changelog, and win over the spec.

## 2026-12-14 — React + TypeScript + Vite + Tailwind, TypeScript held at 6.0

**Context:** The stack was specified. TypeScript 7.0 is current, but `typescript-eslint` 8.76 only supports `<6.1.0`.
**Decision:** Use current versions of everything except TypeScript, pinned to `~6.0`. Dev tools: Vitest (shares Vite's
config), ESLint with the TypeScript and React-hooks rules.
**Consequences:** Revisit the pin when `typescript-eslint` supports 7.

## 2026-12-14 — Install each dependency in the step that first uses it

**Context:** The spec names Zustand, Dexie, Framer Motion, a calendar library and PDF rendering, and asks for minimal,
justified dependencies.
**Decision:** Step 1's only runtime dependencies are React and two fonts. Others arrive with their feature.
**Consequences:** Each library gets a decision entry once it's really needed. Candidates are listed in STATUS.

## 2026-12-14 — Hash-based tabs without a router library

**Context:** Six flat tabs need working links and back/forward, on any static host.
**Decision:** Read the active tab from `location.hash` with a small hook, and build with relative asset paths.
**Consequences:** No server rewrite rules and no router dependency. Reconsider if nested routes become complicated.

## 2026-12-14 — Fonts bundled from npm: Patrick Hand and Caveat Brush

**Context:** The hand-drawn look depends on its fonts, and the app should work offline without contacting a font CDN.
**Decision:** Use `@fontsource/patrick-hand` for text and `@fontsource/caveat-brush` for headings.
**Consequences:** Fonts ship with the build. Step 3 adds the notebook fonts for notes.

## 2026-12-14 — Sketch look from plain CSS, not a drawing library or SVG displacement filters

**Context:** Wobbly borders could come from rough.js, SVG displacement filters, or uneven border radii.
**Decision:** Uneven `border-radius` with a second offset outline. The grain is an inline SVG noise tile.
**Consequences:** No dependency, and text stays crisp. Every card wobbles the same way, which is acceptable.

## 2026-12-14 — SVG for the isometric scene

**Context:** The spec asks for whichever of SVG or Canvas 2D is simpler to maintain. The world is small (a street, a few
buildings, dozens of notes), mostly linework, with fading roofs and tappable objects.
**Decision:** SVG rendered by React, with game logic kept in plain TypeScript.
**Consequences:** Fades, hit-testing and sharp scaling come built in. Per-frame movement should update transforms directly
rather than re-render React. If the late-game factory gets too heavy, only the renderer needs replacing.

## 2026-12-14 — FullCalendar 7 for the calendar views

**Context:** Step 2 needs month, week and day views with checkboxes inside events, and step 11 needs dragging onto the
calendar from outside.
**Decision:** `@fullcalendar/react` 7 (MIT) with its classic theme, recolored through the theme's CSS variables and topped
with our own toolbar. It requires `temporal-polyfill`, so that is installed too.
**Consequences:** About 300 kB of JavaScript (83 kB gzipped), loaded only when the Calendar tab opens. Recurrence stays in
our own code, so the Dashboard and tests don't need the library and it could be swapped out.

## 2026-12-14 — Dexie live queries as the state layer; Zustand waits for the game

**Context:** The plan in ARCHITECTURE was Zustand stores that load from and write through to Dexie. That keeps two copies
of the same data in sync. The spec allows "Zustand (or similar)".
**Decision:** `dexie` for storage and `dexie-react-hooks` for reading it live. Add Zustand in step 4 if the game's runtime
state needs it.
**Consequences:** One source of truth, and several browser tabs stay in step. Reads are asynchronous, so components handle
a brief "loading" value. `fake-indexeddb` is a dev dependency so tests run the real queries.

## 2026-12-14 — Completion keys: one per repeat, one fixed key for a one-off

**Context:** Completions will pay out sticky notes, so moving or re-ticking a task mustn't pay twice, while each day of a
repeating task should pay.
**Decision:** Key completions by `itemId|date` when repeating and `itemId|once` otherwise.
**Consequences:** The game can reward each key once and needs no other rule. Known gap: turning a finished one-off into a
repeating item gives it a new key, so re-ticking that day could pay once more. Accepted as not worth guarding.

## 2026-12-14 — Edits change the whole series

**Context:** Calendar apps often offer "this one / this and later / all" for edits as well as deletes.
**Decision:** Offer the three choices for deleting only. Edits apply to every repeat, and the editor says so.
**Consequences:** Simple data model. To change one day, delete that day and add a one-off.

## 2026-12-14 — Unfinished one-offs stay in the past, in their own tab with a Trash

**Context:** The user decided that unfinished tasks must not carry over to today. They want a tab for them, and a way to throw
them in the trash.
**Decision:** A seventh top-level tab, Unfinished, lists past unticked one-offs with "Do today" and "Throw away", beside a
Trash that can be restored or emptied. Deleting a whole event in the calendar uses the same Trash. Missed days of repeating
events are left out, since one skipped weekly class would otherwise add an entry every week.
**Consequences:** Trashing is a soft delete (`trashedAt`), so every query for active items must exclude it. Notes have no Trash
yet: deleting one asks first and is permanent.

## 2026-12-14 — Own repeat rules instead of an iCalendar (RRULE) library

**Context:** The user asked for more repeat options, such as biweekly. The `rrule` library covers everything but adds a
dependency and a format far larger than we need.
**Decision:** A small `Repeat` type with day, week, month and year units, an interval, and three monthly rules. Replaces the
`weekdays` field; database version 2 migrates existing items.
**Consequences:** Easy to test and display. Importing calendars from other apps would need a translation step. Short months use
their last day, whereas iCalendar skips them.

## 2026-12-14 — Notes are plain text

**Context:** The spec asks for per-note appearance, not formatting inside a note. A rich-text editor would be the largest
dependency in the app.
**Decision:** A title and a plain-text body in auto-growing textareas. The accent color drives the header bar and text
selection, which the spec allows ("headings, or a header bar").
**Consequences:** No bold, lists or highlights inside a note. If wanted later, existing bodies can be imported as paragraphs.

## 2026-12-14 — Four more bundled fonts, loaded with the Notes tab

**Context:** Notes need handwriting, serif, sans and monospace choices.
**Decision:** Caveat, Lora, Nunito and Courier Prime from `@fontsource`, imported by `NotesTab`. Patrick Hand and Caveat Brush
are reused.
**Consequences:** Browsers download only the fonts a page actually uses.

## 2026-12-14 — Handwriting with perfect-freehand, stored apart from notes

**Context:** The user writes with a tablet pen. Strokes need pressure and smoothing, and are far bigger than text.
**Decision:** Add `perfect-freehand` (small, MIT, no dependencies) for stroke shapes and write the pointer handling ourselves.
Ink has its own table, so listing and searching notes stays light. A page with ink keeps the width it was drawn at and scales.
**Consequences:** Ink always lines up with text and ruled lines, but such a page is smaller on a phone instead of reflowing.
Handwriting isn't searchable.

## 2026-12-14 — Common fonts use the device's own copy first

**Context:** The user asked for commonly used fonts. Arial, Calibri and similar can't legally be bundled, and tablets often
lack them.
**Decision:** Ask for the real font first, then a free lookalike, mostly with matching letter widths (Arimo for Arial, Carlito
for Calibri, and so on), bundled from `@fontsource`.
**Consequences:** Eight more font packages, downloaded only when a note uses them. Letter shapes can differ slightly by device.

## 2026-12-14 — No daily bonus note; a coin bonus for finishing the day

**Context:** The spec called tasks the "only" source of notes but also listed a daily bonus note. The user chose: no bonus
note, but a small bonus when every task of the day is finished.
**Decision:** Ticking the last task planned for today pays 10 coins, once per date. Coins rather than a note keep finished
tasks as the only source of notes.
**Consequences:** A day with one task earns the same bonus as a full one. Accepted: it's small, and kinder on light days.

## 2026-12-14 — Game rules are pure functions over one saved row

**Context:** Two tabs may be open, rewards must never double, and later steps add many rules.
**Decision:** Each rule takes a save and returns a new one, and `play()` applies it inside a database transaction. Notes
stay in the world until deposited. Milo's movement is not saved. This replaces the planned Zustand store.
**Consequences:** Rules are easy to test, and closing the app mid-trip loses nothing. New fields on the save will need defaults
for older saves.

## 2026-12-14 — No Motion (Framer Motion) yet

**Context:** The spec names Framer Motion. So far the game needs a per-frame loop for Milo and the camera, plus a few small CSS
animations.
**Decision:** Use `requestAnimationFrame` and CSS. Reconsider in step 7, for the interior fades.
**Consequences:** One less dependency. Differs from the spec, so the user has been told.

## 2026-12-14 — The Factory Floor goes on sale after the festival

**Context:** The spec said buying the Factory Floor ends Act 4, but also that it unlocks only after Act 4 ends.
**Decision (user):** It goes on sale once the festival scenes have played. Buying it opens endless mode.
**Consequences:** The festival is the end of Act 4, and the purchase is the gate into endless mode (steps 6, 9 and 10).

## 2026-12-14 — Planes are kept and upgraded; every parcel costs a note

**Context:** The user wants a plane to take several notes, planes that can be upgraded (storage, weight, distance), and hangars to keep
some in reserve for big-ticket customers. Kept planes that fly for free would earn coins without any real tasks.
**Decision:** A plane costs 3 notes and comes back from every flight. Each parcel is wrapped from 1 note. Four parts with three levels
replace the spec's plane tiers. Big orders must leave all at once, which is what makes a reserve and hangars worth having.
**Consequences:** Finished tasks stay the only fuel. Better planes raise what a note is worth instead of creating coins from nothing.
Step 9 needs rethinking (STATUS, open questions).

## 2026-12-14 — The school's 50 planes are 10 parcels

**Context:** At 3 notes each, 50 real planes would take 150 tasks.
**Decision:** They are little planes to sell at a fair, packed 5 to a parcel, delivered over any number of flights.
**Consequences:** The order takes 10 notes, and the number from the brief survives.

## 2026-12-14 — The rival's building becomes the Factory Floor

**Context:** The spec has a rival across the street who shuts down, and later a factory that needs a place.
**Decision:** ZeroPaper Co. stands across a new side street. After the festival it closes, and the same building is what the player buys.
**Consequences:** The story explains the purchase, and no extra ground is needed.

## 2026-12-14 — Pets are cosmetic and cost coins only

**Context:** The user asked for a pet shop. No effect on play was requested.
**Decision:** Six pets and four things for them, one of each, paid in coins. They have fixed spots and don't block Milo.
**Consequences:** A pure treat that never slows the story unless the player chooses it.

## 2026-12-14 — Six upgrade tracks, with fuel taken from the payment

**Context:** The user wants to upgrade specific things, such as capacity or fuel efficiency, and see it on the plane. Nothing used fuel.
**Decision:** Six tracks of five levels; each changes its own part of the drawing. Fuel costs 2 coins per km per parcel, taken out of the
payment. Payments went up by the same amount, so a plain plane earns what it did before. Customers pay the fuel for orders.
**Consequences:** Fuel efficiency and tips add coins per note, but a parcel still costs a note, so tasks stay the only fuel. Nobody can be
too broke to fly. Replaces the four parts of step 6; old levels carry over.

## 2026-12-14 — The player places everything; the rules protect Milo's path

**Context:** The user wants to design the shop by hand. Furniture could trap Milo or sit where a building will later stand.
**Decision:** Land for every future building and the largest shop is reserved from the start. A placement is refused if Milo could no
longer reach a note or a door. Fixed spots for pets and decorations are gone.
**Consequences:** Buying a building never has to move the player's things. Replaces the earlier "fixed spots" decision for pets. New
buildings need free land, or a migration that moves items.

## 2026-12-14 — Interiors fade with CSS; still no Motion

**Context:** The decision on Motion was put off until the interior fades of step 7.
**Decision:** One opacity per building, changed by CSS transitions. The camera pull-back is part of the existing animation loop.
**Consequences:** No animation library is planned any more. This differs from the spec's suggested stack.

## 2026-12-14 — Prices up by about 30%

**Context:** The user found the step 6 costs slightly low and wants the game to last longer.
**Decision:** Raise story gates, hangars, decorations and pets by roughly 30%. Plane parts stay near their old price per level, but
there are more tracks and levels. Payouts and the value of a note are unchanged.
**Consequences:** The story takes 219 tasks by recycling only, or 136 with deliveries. Things already bought are not charged again.

## 2026-12-14 — The player names the main character

**Context:** The user wants to choose the name at the start instead of always playing Milo.
**Decision:** `save.heroName`, asked for on the first screen of the game. "Milo" stays as the working name in code and docs.
**Consequences:** Text on screen goes through `heroName()` and avoids pronouns. A test checks the story for the old name.

## 2026-12-14 — Wages are charged only for days the app is opened

**Context:** The spec has daily wages, which could pile up while the player is away. That clashes with "no real-time deadlines".
**Decision (user):** A day costs wages only if the app was opened that day.
**Consequences:** Time away never costs anything. What happens when the player can't afford a day's wages is still only a proposal: employees
pause, and no debt builds up.

## 2026-12-14 — Employees pause when they can't be paid, and are paid when they first work

**Context:** The user agreed that employees pause without debt. Charging everyone the moment the app opens would still cost coins on days
with nothing for them to do.
**Decision:** Each wage is taken at that person's first piece of work of the day. Replaces "still only a proposal" in the entry above.
**Consequences:** Opening the app just to look at the calendar is free. A wage always buys at least one piece of work.

## 2026-12-14 — Employees work only while the app is open and visible

**Context:** They could also work through the time since the last visit, but a long absence would then spend notes the player never saw.
**Decision:** One clock started in `main.tsx` runs a pure `work()` rule every 2 seconds, on any tab. Nothing is caught up.
**Consequences:** The player sees what the staff do with their notes. Each person's next working time is saved, so reloading or opening
a second browser tab doesn't speed them up.

## 2026-12-14 — The staff leave some notes alone and never buy anything

**Context:** Gates cost notes as well as coins, so a folder or pilot could keep the player from ever affording one.
**Decision:** One "notes the staff leave for you" setting covers everyone, 5 by default. Buildings, plane upgrades and the story stay manual.
**Consequences:** Saving for the Factory Floor means raising the setting to 20 or giving people a day off.

## 2026-12-14 — No plane tiers; machines automate the upgrade tracks

**Context:** The spec's six plane tiers overlap the six upgrade tracks the user asked for in step 7.
**Decision (user):** Drop the tiers. Part stations and factory lines fold and upgrade planes automatically.
**Consequences:** A plane is still defined only by its track levels. Closes open question 1 from STATUS.

## 2026-12-14 — Part stations need the plane maker; factory lines need nobody

**Context:** The spec says stations are "fed by employees", and the factory is the late-game automation.
**Decision:** The plane maker runs the stations after folding, at full price. Lines run on their own every 15 seconds, at 75% of the
coins and all of the notes. Both obey the staff's savings, which gained a coin amount (50 by default).
**Consequences:** Stations add no wage of their own. A line can't build a plane in one go: it folds and then upgrades step by step,
so it never spends a large sum at once.

## 2026-12-14 — Seasonal events are limited and sell only decorations

**Context:** Limited-time events seemed to clash with "no real-time deadlines".
**Decision (user):** Keep them: they only offer special items and never touch the story. They return on the same dates each year.
**Consequences:** Closes the open question. Nothing in the story, coins or planes may ever depend on an event.

## 2026-12-14 — The idle bonus is a welcome back, not free notes

**Context:** The spec's "notes accumulate if you don't play" would create notes without tasks, which the user ruled out with the daily
bonus note.
**Decision:** Notes from tasks already wait on the grass. On the first visit of a day the player can bring them all in at once.
**Consequences:** No fuel is invented. Nothing else happens while the app is closed.

## 2026-12-14 — A seeded daily board, and museum dates recorded by the clock

**Context:** The board must be the same all day on every tab without storing it, and the museum needs dates.
**Decision:** The board is generated from the day's date; the save only keeps parcels sent today. The 2-second clock records milestone
days alongside the staff's work.
**Consequences:** Board jobs can't be shown in advance or carried over. Old saves date their milestones to the first day they open step 10.

## 2026-12-14 — The Claude hub is kept by hand, and its inbox drags with FullCalendar's own tool

**Context:** Step 11 asked for Claude projects and chats plus an inbox to drag onto the calendar. There is no official way to read
claude.ai projects or chats.
**Decision:** Projects, chats and inbox items are typed or pasted in and kept in one `claudeItems` table. On the Calendar, items drag
with FullCalendar's `Draggable`, which is already installed and handles touch. On the Dashboard a small pointer drag drops onto
today's tasks. Every item also has buttons, so dragging is never required. Only http(s) links are saved.
**Consequences:** No new dependency. A dropped item makes an ordinary calendar task, so finishing it earns a sticky note like any
other. The inbox item stays until marked done, and shows where it was sent.

## 2026-12-14 — PDFs with pdfjs-dist directly, and box highlights

**Context:** The spec suggests react-pdf "if feasible" for the Grad School tab, with highlights or margin comments at minimum.
**Decision:** Depend on `pdfjs-dist` (6.5), the engine react-pdf wraps, instead of react-pdf: one package instead of nine, and we
need page sizes and our own overlay anyway. It is imported only when a paper opens, so other tabs don't load it. Highlights are
boxes drawn over a page (stored as fractions of the page), each with a color and an optional margin note.
**Consequences:** Works the same with a mouse, finger or pen, and at any zoom. Text can't be selected; text highlights are a
follow-up. `pdfjs-dist` declares Node 22.13+, so installing on older Node prints an engine warning; the app itself is unaffected.

## 2026-12-14 — Canvas through our own pass-through; all-day tasks that tick on submission

**Context:** Step 13. Browsers can't call Canvas's API from another site (CORS), Canvas due times are usually 11:59 PM, and
finished tasks are the game's only fuel.
**Decision:** The dev and preview servers run a small pass-through (`src/canvas/proxy.ts`): GET, `/api/v1/` only, https only,
same-origin pages only, redirects not followed, nothing logged. The token is checked with Canvas before it's saved. Sync is a
button (as the spec asks). Assignments become one-off all-day tasks titled with the course code, showing "due 11:59 PM", in a
blue style; a timed task at 11:59 PM would run past midnight. Work first seen when already submitted or over 14 days past due
isn't brought in, so a new connection doesn't flood the Unfinished tab or pay for old work. An assignment brought in earlier is
ticked once when it's submitted on Canvas, which pays a sticky note like ticking it by hand.
**Consequences:** No new dependency. Sync needs `npm run dev` or `npm run preview`. Edits to a Canvas task's title, day or
details are replaced at the next sync; trashed ones stay trashed; unticking one by hand sticks.

## 2026-12-14 — Canvas can also connect with the calendar feed

**Context:** The user's school greys out "New access token", so the token way can't work for them.
**Decision (user):** Add a second way: the private Calendar Feed address every Canvas account has. The pass-through also
fetches `/feeds/calendars/….ics` addresses (no token sent, no query allowed), and a small reader in `src/canvas/feed.ts`
turns its assignment entries into the API's shape so the same sync plan runs. Time zones use `temporal-polyfill`, already
installed for FullCalendar; no new dependency.
**Consequences:** Feed-connected sync never ticks anything (the feed has no submissions); the user ticks Canvas tasks, which
pays notes as usual. The feed address is a secret like the token and is handled the same way.

## 2026-12-14 — Planes are folded at a table in the shop, not from the side panel

**Context:** The user wanted plane-making to happen in the game itself, not in the side cards.
**Decision (user):** A fixed folding table stands in the shop's front corner (tile 9,9, a shop fixture so it is solid and
inside at every shop size). Tapping it walks the character over and folds a plane; `whyNoFold` explains a refusal in the
status line. The Planes card keeps upgrades and paint, and only says where the table is.
**Consequences:** Furniture can't be placed on the table or block every spot beside it. A save that already had furniture on
that tile keeps it (only the user's own save existed, and it had none). The plane maker machine still folds on its own.

## 2026-12-15 — Game actions move into the world, starting with the recycling bin

**Context:** The user wants most gameplay to happen in the game window, not the side cards. Their example: tap a recycling
bin, and a window pops up over the bin (staying with it as the view moves) to choose how many notes, with arrows or typing.
**Decision (user):** A generic pinned window in `Scene.tsx` and a `Tappable` wrapper in `World.tsx`, first used by a
recycling bin at tile 10,9 (kept free like building land, solid to walk through). The Stockpile card now only points to it.
The folding table (previous entry) is the other in-world action so far.
**Consequences:** Other side cards (deliveries, upgrades, building, staff) can move the same way, one at a time; which ones
is up to the user. The pinned window is HTML over the SVG, so it stays readable and touch-sized at any zoom.

## 2026-12-15 — Deliveries start from a tapped plane

**Context:** Next step of moving gameplay into the game window; the user picked deliveries.
**Decision (user):** Tapping a parked plane opens its window (the pinned window from the recycling bin, now with a fixed
header and a scrolling body). Trips go with that plane: `planTrip`, `sendTrip`, `planBoard` and `sendBoard` take an
optional plane id, and `planOrder`/`sendOrder` put that plane first. Flights out and "welcome home" moved to a small
board in the game window's corner. The Deliveries side card only explains this and lists waiting customers.
**Consequences:** Choosing the plane is now the player's job; the automatic best-plane choice remains for the pilot. Planes
in hangars can only be tapped from inside the hangar, like the folding table in the shop.

## 2026-12-15 — Upgrades are bought at for-sale signs

**Context:** Next step of moving gameplay into the game window; the user picked building upgrades.
**Decision (user):** Every upgrade is sold at exactly one FOR SALE sign: the shop's improvements on a sign by the door (tile
11,6, kept free like building land), each building on its own lot, the Factory Floor across the side street. Tapping a sign
opens the pinned window to buy. The Build card is gone; "Next milestone" stays as a guide and says where its sign is, and
that sign is yellow.
**Consequences:** Signs aren't solid, so they never change where anyone can walk. Lots for hangars and the paint shop are far
from the shop, so the player may need to walk over (or the camera follows) to see them.

## 2026-12-15 — Plane upgrades happen at the workshop's workbench

**Context:** Next step of moving gameplay into the game window; the user picked plane upgrades.
**Decision (user):** The workbench along the Plane Workshop's back wall is tappable from inside (`WORKBENCH` in
`world.ts`). Its pinned window picks a plane, then shows the part upgrades or the look (name, colors, marking). The
"keep in reserve" switch moved to each plane's delivery window, since it's about deliveries. The Planes card now only
counts spaces and says where each thing happens.
**Consequences:** Upgrading needs a walk to the workshop, like folding needs the shop. Part stations and factory lines
(the Machines card) are unchanged.

## 2026-12-15 — Staff are managed by tapping them and the hiring board

**Context:** Last of the side-panel actions the user asked to move into the game window.
**Decision (user):** Pinned windows can now follow a worker (`at: { worker, z }`, resolved every frame from the crew's
walkers). Tapping someone at work opens their settings; the hiring board on the shop's door wall (`HIRING_BOARD`) opens
hiring plus everyone's on/off duty switches, because people off duty aren't in the world to tap.
**Consequences:** The window closes when its worker goes off duty. The Machines card (part stations, factory lines) and the
Museum are the side cards still holding actions.

## 2026-12-15 — Machines in the game; museum letters with quotes; a Jobs tab

**Context:** The user asked for the machines in the game window, achievements that send museum letters with quotes that can be
pinned to the dashboard (the museum itself stays a side card), and a tab to track job applications.
**Decision:** Stations live in the workbench window, lines in a window over the Factory Floor, savings on the HIRING board.
Achievements count only real work (finished tasks and all-done days from the rewards table) and pay nothing in the game.
Quotes are assigned to letters in arrival order rather than tied to an achievement, so the user's list can grow at the end
without changing letters already read; no quotes are invented, so a letter without one says it's waiting. The pinned quote
lives in the game save and the Dashboard (a tab) reads it. Jobs is a new table (v9) with a status history; no dependency.
**Consequences:** Adding quotes means appending to `QUOTES` in `logic/letters.ts`. Jobs data, like everything else, has no backup yet.

## 2026-12-15 — Installable offline web app, one-file backups, and a Cloudflare Worker for Canvas

**Context:** The user wants the app on desktop, an iPad and an Android tablet, and able to run on a tablet alone.
**Decision:** One web build that installs from a static https host and caches itself (a hand-written service worker made
at build time; no dependency such as vite-plugin-pwa). Not native packages: an iPad build needs a Mac, Xcode and a paid
Apple account, and a server on the tablet isn't possible on iPadOS and is fragile on Android. Data stays per device; a
backup file (everything but the Canvas connection, whose secrets shouldn't travel in a file) moves it. Canvas without a
computer goes through the user's own free Cloudflare Worker, built from the same `canvasProxy()` rules, guarded by a key,
the app's address, and optionally one Canvas address. The user chose the Worker over desktop-only Canvas sync.
**Consequences:** `npm run check` also builds the Worker. Automatic sync between devices is not built; it would need
cloud storage, a bigger decision.

## 2026-12-15 — Host on Vercel, with the Canvas pass-through as a Vercel function

**Context:** The user has Vercel domains and asked to host there.
**Decision:** The same `canvasProxy()` rules run as a Vercel function on the app's own address (`vercel.json` rewrites
`/canvas-proxy/…`), so the app needs no pass-through setting and no Cloudflare account. On a public address it refuses
everything until `CANVAS_ORIGIN` names the school, and serves only same-site browser requests. The function is built to
plain JS and committed (`api/canvas-proxy.js`) so Vercel needn't compile the project's TypeScript settings. The
Cloudflare Worker stays for other hosts.
**Consequences:** Rebuild and commit `api/canvas-proxy.js` when the pass-through changes (`npm run check` rebuilds it).

## 2026-12-15 — The Vercel pass-through serves any instructure.com school

**Context:** With the app live on the user's domain, the user wants Canvas sync to work for anyone's school, not one
set in `CANVAS_ORIGIN`.
**Decision:** Allow any `https://*.instructure.com` origin (default port) with no setup, plus an optional comma-separated
`CANVAS_ORIGIN` list for schools on their own domain. Fully open (any https host) was rejected: anyone can reach the
function, so it would let strangers fetch `/api/v1/…` from any server through the user's domain. The other rules
(GET, Canvas API and feed paths only, no redirects, same-site) are unchanged.
**Consequences:** Strangers could still use the function to reach instructure.com, costing some Vercel allowance. The
Cloudflare Worker keeps its single-school `CANVAS_ORIGIN`.
