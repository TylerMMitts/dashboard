# Game design: as implemented

Only rules that exist in code. The requested design is in [SPEC.md](SPEC.md) under "GAME"; contradictions in it that need
an answer are in [STATUS.md](STATUS.md) under "Open questions". Every number below lives in `src/game/logic/catalog.ts`.

| Area | Build step | Status |
|---|---|---|
| Core loop: collect, deposit, recycle, fold, deliver, build | 4–5 | Built |
| Story acts and upgrade gates | 6 | Not yet implemented |
| Building interiors | 7 | Not yet implemented |
| Employees and wages | 8 | Not yet implemented |
| Plane tree, parts, factory | 9 | Not yet implemented |
| Endless mode, museum, journal | 10 | Not yet implemented |

## Where notes and bonuses come from

- **One finished task = one sticky note** on the grass. Each day of a repeating task counts separately. Unticking and
  re-ticking never pays again. Nothing inside the game creates notes.
- **All-done bonus: 10 coins**, once per day, when the last task planned for today is ticked. Trashed tasks don't count
  against it. Ticking past or future days never triggers it, and tasks added afterward don't undo it. There is no daily
  bonus note.
- Uncollected notes wait forever. Up to 12 show at once; the rest appear as spots free up.

## Collecting

- Tapping a note, or "Send Milo", sends him to fetch it. He carries up to 5 per trip and drops them at the door, where they
  join the stockpile. Tapping open ground makes him stroll there, unless he's on a trip.
- A note counts only once deposited. If the app closes mid-trip, the notes are back on the grass.

## Spending

| Action | Cost | Result |
|---|---|---|
| Recycle | 1 note | 5 coins |
| Fold planes | 1 note | 2 planes |
| Send to the park | 1 plane, 2 min | 4 coins, 1 reputation |
| Send to the library | 1 plane, 5 min | 6 coins, 1 reputation |
| Send to the harbor | 1 plane, 12 min | 9 coins, 2 reputation |

- Folding and flying always beats recycling, but takes time. Payments wait until collected, however late.
- Reputation only accumulates for now; step 6 gives it a purpose.

| Upgrade | Price | Needs | Effect |
|---|---|---|---|
| OPEN sign | 15 coins | – | Unlocks deliveries |
| Flower pot | 12 coins | OPEN sign | Decoration |
| Bench | 25 coins, 1 note | OPEN sign | Decoration |
| Street lamp | 40 coins, 1 note | OPEN sign | Decoration |
| Awning | 60 coins, 2 notes | OPEN sign | Decoration |

Recycling 3 notes, or 1 note plus an all-done bonus, buys the OPEN sign.
