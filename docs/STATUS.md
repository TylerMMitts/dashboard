# Status

Last updated: 2026-12-14. Step numbers refer to the build plan in [SPEC.md](SPEC.md).

## Done

- **Step 1:** project scaffold and tooling, sketch shell (paper background, grain, tab bar, six tabs), context docs.

## In Progress

- Nothing. Step 1 is waiting for the user's review.

## Next

- **Step 2:** calendar (month/week/day, repeating events, checkboxes), event bus, Zustand and Dexie, and real data in the
  Dashboard's "Today's tasks" card.
  - Calendar candidate: FullCalendar (MIT). It has all three views, weekday recurrence, custom event content for
    checkboxes, and dragging in from outside, which step 11 needs. Its current React package (7.x) also requires
    `temporal-polyfill`. Confirm it can be restyled to the sketch look before committing to it.
- **Step 3:** notes with per-note styling.
- **Step 4:** game scene and core loop. Motion (formerly Framer Motion) is the specified animation library.

## Blocked

- Nothing.

## Open questions for the user

None block step 2. The proposed answers apply only if the user agrees.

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

- Calendar, Notes, Claude, Grad School and Game tabs are placeholders that list what's coming.
- Dashboard cards have no data. The shop picture is a static drawing, not a game preview.
- Integrations: see [INTEGRATIONS.md](INTEGRATIONS.md). None exist yet.
- Not tested on a physical tablet, only at emulated sizes in the desktop app's built-in browser.
