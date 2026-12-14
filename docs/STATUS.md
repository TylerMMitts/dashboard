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

## In Progress

- Nothing. Step 3 is waiting for the user's review.

## Next

- **Step 4:** game scene and core loop. Motion (formerly Framer Motion) is the specified animation library. Ask open question
  2 first.

## Blocked

- Nothing.

## Open questions for the user

Number 2 should be settled before step 4. The proposed answers apply only if the user agrees.

1. **Factory Floor (before step 6).** The spec says buying it ends Act 4, and also that it unlocks only after Act 4 ends.
   Proposal: it goes on sale once the festival scenes have played, and buying it opens endless mode.
2. **Note sources (before step 4).** Task completions are the "only" source, but there is also a daily bonus note and
   notes that "accumulate if you don't play". Proposal: the daily bonus is the single exception, and "accumulate" means
   notes from finished tasks wait in the world until collected.
3. **The 50-plane order (before step 6).** At one note per plane it takes about 50 finished tasks. Proposal: one note
   makes several planes, tuned in step 6.
4. **Wages while away (before step 8).** Proposal: wages are charged only for days the app is opened, and unpaid employees
   pause instead of building up debt.
5. **Limited-time events (before step 10).** These conflict with "no real-time deadlines". Proposal: seasonal events come
   back, so nothing is missed for good.

## Stubbed / Follow-ups

- Nothing listens to `task:completed` yet (step 5), so finishing a task has no effect in the game.
- Canvas assignments: the `source: 'canvas'` type exists, but nothing creates or displays it differently yet (step 13).
- Can't edit a single day of a repeating event, and events can't cross midnight. Deliberate limits for now.
- Repeats can end on a date, but not "after N times".
- Notes are plain text, and deleting a note is permanent (no Trash for notes).
- Claude, Grad School and Game tabs are placeholders that list what's coming.
- The Dashboard shop picture is a static drawing, not a game preview, and stats cover tasks only.
- Integrations: see [INTEGRATIONS.md](INTEGRATIONS.md). None exist yet.
- Not tested on a physical tablet, only at emulated sizes with mouse clicks. Touch dragging in the
  calendar is the main thing to try.
