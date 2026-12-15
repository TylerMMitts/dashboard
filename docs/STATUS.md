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

## In Progress

- Nothing. Step 9 is waiting for the user's review.

## Next

- **Step 10:** endless mode: daily delivery board, museum, idle bonus. Needs an answer to open question 1 first.

## Blocked

- Nothing.

## Open questions for the user

The proposed answers apply only if the user agrees.

1. **Limited-time events (before step 10).** These conflict with "no real-time deadlines". Proposal: seasonal events come
   back, so nothing is missed for good.

## Stubbed / Follow-ups

- Tasks ticked before the game existed pay nothing, unless they are ticked again.
- Endless mode's extras (delivery board, museum, idle bonus) are step 10. The factory can't be walked into; its lines show as conveyors outside.
- Factory lines and the plane maker share the free plane spaces, first come first served.
- Reputation has no use yet (step 10).
- Employees work only while the app is open and in front. There is one of each job, and they can't be let go, only given days off.
- The workshop, paint shop and hangars can be entered but have fixed furniture; only Milo's shop and land can be decorated.
- Design mode zooms with buttons only, not by pinching.
- Handwriting isn't searchable, and strokes can be erased but not selected or moved.
- Canvas assignments: the `source: 'canvas'` type exists, but nothing creates or displays it differently yet (step 13).
- Can't edit a single day of a repeating event, and events can't cross midnight. Deliberate limits for now.
- Repeats can end on a date, but not "after N times".
- Notes are plain text, and deleting a note is permanent (no Trash for notes).
- Claude and Grad School tabs are placeholders that list what's coming.
- Integrations: see [INTEGRATIONS.md](INTEGRATIONS.md). None exist yet.
- Not tested on a physical tablet, only at emulated sizes with a mouse and simulated pen and
  touch. Try writing with a real pen (pressure, resting palm, finger scrolling), and touch dragging in the calendar and in design mode.
