# Changelog

Newest first. 2–5 bullets per session.

## 2026-12-15 — Vercel pass-through works for any school

- The Vercel Canvas pass-through now serves any school on instructure.com with no setup; `CANVAS_ORIGIN` is optional,
  a comma-separated list of schools with their own Canvas domain.
- Fixed "That is not a Canvas API address" for calendar feeds on Vercel: its rewrite added a second copy of the path to
  the query, so the feed address no longer looked like one.

## 2026-12-15 — Ready for Vercel; plain commit messages

- `vercel.json` and a Vercel function (`api/canvas-proxy.js`) so a copy on Vercel syncs Canvas with no computer or Worker.
- Removed the Co-Authored-By line from every earlier commit message, at the user's request (old history on `backup-before-reword`).

## 2026-12-15 — Install on tablets, offline, backups, Cloudflare Worker

- Built copies install as an app (iPad, Android, desktop) and run offline; a notice offers new versions.
- The Dashboard's "This device" card saves everything to a backup file and restores it.
- A Cloudflare Worker (`npm run build:worker`) lets Canvas sync with no computer; set it up under "Syncing without a computer".
- Fixed while testing: the offline copy didn't load its scripts when a server marked them as varying by Origin.

## 2026-12-15 — Machines in the game, museum letters, Jobs tab

- Part stations are in the workbench's Stations tab; factory lines open by tapping the Factory Floor; savings are on the HIRING board.
- Finishing tasks and clearing days earns museum letters with a quote (Wendell Berry's is the first); pin one to the Dashboard.
- New Jobs tab: track applications, their status, applied date, link, notes and history.
- Fixed: a link without https no longer blocks the Jobs form.

## 2026-12-15 — Staff in the game window

- Tap the HIRING board beside the shop door to hire, and to put anyone on or off duty.
- Tap someone at work for a window that follows them as they walk: status, how they work, name and color.
- The Staff card is now a short list of who works here.

## 2026-12-15 — Workshop workbench

- Plane upgrades and looks moved to the workbench inside the Plane Workshop: tap it for a pinned window with a plane picker.
- "Keep in reserve for big orders" is now a switch in each plane's delivery window.
- The Planes card is a short summary of spaces and where to fold, send and upgrade.

## 2026-12-15 — For-sale signs

- Upgrades are bought at FOR SALE signs in the game: by the shop door for the shop itself, on each empty lot for its building.
- Tapping a sign opens a pinned window with the price, what's missing, and Buy; the next milestone's sign is yellow.
- The Build card is gone, and "Next milestone" now points to its sign instead of having a Buy button.

## 2026-12-15 — Deliveries in the game window

- Tap a parked plane to open its window: orders, today's board and everyday trips, with that plane's load and pay.
- Sending uses the tapped plane (orders use it first). Flights out and "welcome home" are on a small board in the game
  window's corner; the Deliveries side card now only points there.
- Pinned windows got a fixed header with the close button, and a body that scrolls when it's long.

## 2026-12-15 — Recycling bin

- **Requirement change (user):** most gameplay should happen in the game window. First step: a green recycling bin by the
  shop replaces the Recycle buttons.
- Tapping it opens a small window pinned above the bin that follows it as the view moves: ▲/▼, type a number, or All.
- New reusable pieces for this: `pinned` windows in `Scene.tsx` and `Tappable` in `World.tsx`.

## 2026-12-14 — Folding table

- **Requirement change (user):** planes are made in the game world. A folding table in the shop's front corner replaces the
  "Fold a plane" button; tap it and the character walks over and folds one, and the new plane floats off the table.
- Furniture can't cover the table or block the spot in front of it.

## 2026-12-14 — Step 14: polish

- Checked every tab at phone, tablet and desktop widths with sample data; nothing scrolls sideways.
- Folding sections, standalone links and breadcrumbs grew to a 44 px tap height.
- The shop designer zooms with a two-finger pinch, or Ctrl+scroll and trackpad pinch on a computer.
- README finished: how the dashboard and game connect, using it on a tablet, and where data lives.

## 2026-12-14 — Canvas calendar feed

- **Requirement change (user):** the user's school turns off access tokens, so Canvas can also connect with the Calendar Feed address.
- Added a calendar feed reader; feed assignments show as the same blue tasks but aren't ticked automatically.
- `vite.config.ts` imports the pass-through with its `.ts` extension, as Vite's coming config loader requires.

## 2026-12-14 — Step 13: Canvas sync

- Added Canvas sync: connect with your Canvas address and access token on the Calendar tab, then press Sync Canvas.
- Assignments show as blue all-day tasks with their due time, update on each sync, and tick once submitted on Canvas.
- Added a Canvas pass-through to the dev and preview servers, and database version 8.
- Tested only against a pretend Canvas so far.

## 2026-12-14 — Step 12: the Grad School tab

- Added the Grad School tab: papers in folders with tags, authors, year, reading status, a summary and a link.
- PDFs can be added with a button or dropped on the page, and are shown page by page with zoom.
- Added box highlights in four colors, each with a margin note, listed in reading order.
- Added the `pdfjs-dist` dependency and database version 7.

## 2026-12-14 — Step 11: the Claude tab

- Added the Claude tab: projects with saved chats and snippets, and an inbox for things to do later. Everything is added by hand.
- Inbox items can be dragged onto a day or time on the Calendar, or onto today's tasks on the Dashboard, or sent with a picker.
- Added database version 6 with the `claudeItems` table.

## 2026-12-14 — Step 10: endless mode

- Added today's delivery board: three customers a day who pay extra, and VIPs who come with reputation. The pilot flies it too.
- Added the museum: 15 milestones as paper dioramas, with dates, and a journal to reread the story.
- Added a daily welcome back that brings in every waiting note at once.
- **Decided (user):** seasonal events stay. Four yearly events sell eight special decorations.
- Fixed the code style of the Machines card, which a formatter had changed in step 9.

## 2026-12-14 — Step 9: part stations and factory lines

- **Requirement change (user):** no separate plane tiers. Machines fold and upgrade planes along the existing upgrade tracks instead.
- Added six part stations, run by the plane maker, that keep one track of every plane up to a chosen level.
- Added up to two factory lines that fold planes to a design and keep them up to it, for a quarter fewer coins.
- The staff's savings now include coins. Stations show on the workshop bench; lines as conveyors and smoke at the factory.

## 2026-12-14 — Step 8: employees

- Added a hiring board and five employees, each with one job, an on-duty switch, a name and a color. They walk around the world.
- **Decided (user):** wages are charged only for days the app is opened. Employees who can't be paid pause, with no debt.
- The painter repaints the workshop, stall, paint shop and hangars in a chosen set of colors.
- Fixed: Milo could freeze just before reaching a note if the game saved at that moment. Rare before, common with staff at work.

## 2026-12-14 — Step 7: interiors, design mode, deeper plane upgrades

- Buildings can be walked into: roof and near walls fade, the camera eases back, and doors are the only way through.
- **Requested (user):** six separate plane upgrade tracks (capacity, lift, range, speed, fuel efficiency, gentle landing), each
  changing how the plane looks, plus plane colors, markings and names.
- **Requested (user):** a shop designer with 58 items to place by hand, wallpapers, floors, paint and a name sign. Pets and old
  decorations became items too.
- **Requirement change (user):** higher costs for a longer game. The story now takes 136–219 tasks instead of 105–166.
- **Requirement change (user):** the player names the main character at the start; the game no longer calls them Milo.
- Database version 5 converts older games. Added two shop expansions and two far destinations.

## 2026-12-14 — Step 6: story, upgradeable planes, pet shop

- Added the five-act story with dialogue, upgrade gates, a rival across the road, and a "Next milestone" card.
- **Requirement change (user):** a plane takes 3 notes, is kept, and can be upgraded. Added hangars, a reserve and big-ticket customers.
- **Requested (user):** a pet shop with six pets and four things for them.
- The Paint Shop paints Milo's walls and roof. New buildings appear in the street as they're bought.
- Added a task-cost overview to GAME_DESIGN, checked by a simulated playthrough. Database version 4 converts older games.

## 2026-12-14 — Steps 4 and 5: the game, plus handwriting and folders

- **Requirement change (user):** no daily bonus note. Finishing everything planned for a day pays 10 coins instead.
- **Requested (user):** Notes opens on drawn folders and page previews, pages can be written on with a pen, and common fonts
  are available. Database version 3.
- Added the game scene: an isometric street and shop, Milo walking with a following camera, and notes to tap or fetch.
- Added the core loop: deposit, recycle, fold planes, timed deliveries and five things to build.
- Finished tasks now drop sticky notes, once each; the Dashboard shows the live shop and its coins.

## 2026-12-14 — Step 3: notes, plus calendar changes

- **Requirement change (user):** unfinished tasks don't carry over. Added an Unfinished tab and a Trash with restore.
- **Requirement change (user):** more repeat options. Events repeat every N days, weeks, months or years; the database moved
  to version 2 and converts existing events.
- Added notes: folders, search, autosave and a Style panel with presets, colors, fonts, spacing and paper types.
- New notes take their style from the folder or an app-wide default; hard-to-read colors trigger a warning with a fix.

## 2026-12-14 — Step 2: calendar and event bus

- Added the calendar: month, week and day views, weekday repeats, an event editor, and checkboxes in week and day views.
- Added the event bus; each new tick announces `task:completed` with a key the game can use to avoid double rewards.
- The Dashboard now has a working checklist with quick add, and counts of finished tasks.
- Data is stored in IndexedDB through Dexie. Softened the paper grain.

## 2026-12-14 — Step 1: scaffold

- Set up Vite, React, TypeScript, Tailwind, ESLint and Vitest, with `npm run check` to run everything.
- Built the sketch shell: paper background with grain, hand-drawn tab bar (bottom bar on phones), six linked tabs.
- Added a Dashboard layout with honest empty states and a drawing of Milo's shop; other tabs list what's coming.
- Created the context docs, plus `SPEC.md` with the original brief.
- Logged five spec questions in STATUS, including a contradiction about when the Factory Floor unlocks.
