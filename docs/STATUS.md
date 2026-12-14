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

## In Progress

- Nothing. Steps 4 and 5 are waiting for the user's review.

## Next

- **Step 6:** story acts and upgrade gates. Ask open questions 1 and 2 first.

## Blocked

- Nothing.

## Open questions for the user

Numbers 1 and 2 should be settled before step 6. The proposed answers apply only if the user agrees.

1. **Factory Floor (before step 6).** The spec says buying it ends Act 4, and also that it unlocks only after Act 4 ends.
   Proposal: it goes on sale once the festival scenes have played, and buying it opens endless mode.
2. **The 50-plane order (before step 6).** One note now folds 2 planes, so it takes 25 finished tasks. Proposal: raise that
   through paper upgrades, or make the order smaller.
3. **Wages while away (before step 8).** Proposal: wages are charged only for days the app is opened, and unpaid employees
   pause instead of building up debt.
4. **Limited-time events (before step 10).** These conflict with "no real-time deadlines". Proposal: seasonal events come
   back, so nothing is missed for good.

## Stubbed / Follow-ups

- Tasks ticked before the game existed pay nothing, unless they are ticked again.
- Reputation has no use yet (step 6), and the shop can't be entered (step 7).
- Handwriting isn't searchable, and strokes can be erased but not selected or moved.
- Canvas assignments: the `source: 'canvas'` type exists, but nothing creates or displays it differently yet (step 13).
- Can't edit a single day of a repeating event, and events can't cross midnight. Deliberate limits for now.
- Repeats can end on a date, but not "after N times".
- Notes are plain text, and deleting a note is permanent (no Trash for notes).
- Claude and Grad School tabs are placeholders that list what's coming.
- Integrations: see [INTEGRATIONS.md](INTEGRATIONS.md). None exist yet.
- Not tested on a physical tablet, only at emulated sizes with a mouse and simulated pen and
  touch. Try writing with a real pen (pressure, resting palm, finger scrolling) and touch dragging in the calendar.
