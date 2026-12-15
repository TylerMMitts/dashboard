# Status

Last updated: 2026-12-14. Step numbers refer to the build plan in [SPEC.md](SPEC.md).

## Done

- **Step 1:** project scaffold and tooling, sketch shell (paper background, grain, tab bar, six tabs), context docs.

- **Step 2:** calendar with month/week/day views, repeating events, checkboxes in week and day views, create/edit/delete,
  dragging one-offs; event bus with `task:completed`; Dashboard checklist, quick add and completion counts.

- **Requested after step 2:** repeats by day, week, month or year at any interval (including biweekly and "second Monday");
  Unfinished tab; Trash with restore.
- **Step 3:** notes with folders and subfolders, search, autosave, full per-note styling with presets, contrast warning, and
  default styles per folder or for the whole app.
- **Requested after step 3:** drawn folders to open, note previews, handwriting with a pen, common fonts, and a coin bonus for
  finishing everything planned for a day.
- **Steps 4 and 5:** isometric scene, Milo, camera, and the loop of collecting, depositing, recycling, folding, delivering and
  building. Finished tasks drop sticky notes. Step 5 was done with step 4 because the game has no notes without it.
- **Step 6:** five story acts with upgrade gates, dialogue, and a "Next milestone" card. The user's new plane rules: 3 notes a plane,
  planes are kept and upgraded, hangars, a reserve, and big-ticket customers. Also a pet shop and shop painting.
- **Step 7:** walk-in interiors for the shop, workshop, paint shop and hangars. With it, at the user's request: six plane upgrade
  tracks that each change the drawing, plane paint and names, 58 placeable items, design mode, wallpapers and floors, two
  shop expansions, and prices up by about 30%.
- **Requested after step 7:** the player names the main character when the game first opens.
- **Step 8:** hiring board and five employees (runner, folder, plane maker, pilot, painter) with settings, wages, names and colors.
- **Step 9:** part stations and factory lines that fold and upgrade planes. At the user's choice, the spec's six plane tiers were dropped.
- **Step 10:** endless mode: a daily delivery board with VIP customers, the museum and story journal, a welcome back that brings
  in waiting notes at once, and four yearly seasonal events that sell special decorations.
- **Step 11:** the Claude tab, kept by hand: projects, saved chats and an inbox. Inbox items drag onto the Calendar (a day or a
  time) or onto today's tasks on the Dashboard; anything can also be sent with a day and time picker.
- **Step 12:** the Grad School tab: papers in folders with tags, authors, year, reading status, a summary and a link; PDFs
  stored in the browser and shown with pdf.js; box highlights in four colors with margin notes.
- **Step 13:** Canvas sync. The user connects with their Canvas address and an access token (checked before saving); a
  "Sync Canvas" button brings dated assignments onto the calendar as blue all-day tasks with their due time, updates them, and
  ticks them once submitted. Requests go through a pass-through in the dev and preview servers.
- **After step 13 (user request):** the user's school greys out access tokens, so Canvas can also connect with the private
  Calendar Feed address. Same blue tasks, but nothing is ticked automatically (the feed has no submissions).
- **Step 14:** polish. Every tab was checked at phone (375), tablet (1024) and desktop (1440) widths with sample data: no
  sideways scrolling anywhere. Tap targets that were under 44 px (folding sections, standalone links, breadcrumbs) were
  enlarged; tick boxes already had a padded tap area. The shop designer now zooms with a pinch or Ctrl+scroll. README
  finished: how it fits together, tablet use, where data lives.

- **After step 14 (user requests):** most actions moved into the game window (recycling bin, planes, for-sale signs,
  workbench, staff, hiring board, Factory Floor). Museum letters with quotes, pinnable to the Dashboard. A Jobs tab.

- **Installable, offline, backups (user request):** built copies install on iPad, Android and desktop and run offline; a
  backup file on the Dashboard; a Cloudflare Worker for Canvas sync with no computer.

## In Progress

- Nothing. All 14 build steps are done; waiting for the user's review and a first real Canvas sync.

## Next

- Help the user put the app on a host and set up the Cloudflare Worker, then try installing on the iPad and Android tablet.

## Blocked

- Nothing.

## Open questions for the user

- Which static host to put the app on.

- More quotes for the museum letters.

## Stubbed / Follow-ups

- Tasks ticked before the game existed pay nothing, unless they are ticked again.
- The factory can't be walked into; its lines show as conveyors outside.
- Only one museum quote exists so far (the user will send more); letters past the first wait for theirs.
- Museum milestones reached before step 10 carry the day the museum first saw them, not the day they happened.
- The "idle bonus" is only the welcome back: no notes or coins are made while away, because tasks are the only fuel (DECISIONS).
- Factory lines and the plane maker share the free plane spaces, first come first served.
- Employees work only while the app is open and in front. There is one of each job, and they can't be let go, only given days off.
- The workshop, paint shop and hangars can be entered but have fixed furniture; only Milo's shop and land can be decorated.
- Handwriting isn't searchable, and strokes can be erased but not selected or moved.
- Canvas sync has only been tested against a pretend Canvas, never the user's school. It works only while the app runs with
  `npm run dev` or `npm run preview`; a static build has no pass-through (INTEGRATIONS).
- Canvas sync is manual (the button); it doesn't run on its own. The token or feed address is stored unencrypted in this
  browser's database.
- The feed only has what Canvas puts in a calendar: no points and no submissions, and course names as Canvas writes them in
  brackets. Calendar events that aren't assignments (class meetings, office hours) are left out.
- Can't edit a single day of a repeating event, and events can't cross midnight. Deliberate limits for now.
- Repeats can end on a date, but not "after N times".
- Notes are plain text, and deleting a note is permanent (no Trash for notes).
- Each device keeps its own data; backups move it by hand. No automatic sync between devices.
- The app isn't on a host yet, so it can't be installed on a tablet until the user picks one (GitHub Pages, Netlify,
  Cloudflare Pages…). The Cloudflare Worker is written but not set up; tested only on this computer, not on Cloudflare,
  an iPad or an Android tablet.
- Grad School highlights are boxes drawn over the page, not selected text, and PDF text can't be selected or searched. Search
  covers titles, authors, tags, summaries and margin notes only. Replacing a PDF deletes its highlights.
- PDFs live in this browser only, like everything else, so a big library uses browser storage (100 MB limit per file).
- The Claude tab can't read claude.ai: projects and chats are added by hand (INTEGRATIONS). Its items can't be edited after
  saving, only moved between projects, deleted, or re-added.
- Dragging the inbox onto the Dashboard only works for today's tasks. On the Calendar, drag in the month, week or day view.
- Integrations: see [INTEGRATIONS.md](INTEGRATIONS.md). Only the hand-kept Claude hub exists; no outside service is connected.
- Not tested on a physical tablet, only at emulated sizes with a mouse and simulated pen and
  touch. Try writing with a real pen (pressure, resting palm, finger scrolling), and touch dragging in the calendar and in design mode.
