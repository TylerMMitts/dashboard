# Game design: as implemented

Only rules that exist in code. The requested design is in [SPEC.md](SPEC.md) under "GAME"; contradictions in it that need
an answer are in [STATUS.md](STATUS.md) under "Open questions". Every number below lives in `src/game/logic/catalog.ts`.

| Area | Build step | Status |
|---|---|---|
| Core loop: collect, deposit, recycle, deliver, build | 4–5 | Built |
| Story acts and upgrade gates | 6 | Built |
| Plane upgrades, hangars, big-ticket customers | 6 (user request) | Built; replaces most of the spec's plane tree |
| Pet shop | 6 (user request) | Built, cosmetic |
| Building interiors | 7 | Not yet implemented |
| Employees and wages | 8 | Not yet implemented |
| Part Stations, factory lines | 9 | Not yet implemented; the Factory Floor is only a building so far |
| Daily delivery board, museum, journal | 10 | Not yet implemented |

## Where notes and bonuses come from

- **One finished task = one sticky note** on the grass. Each day of a repeating task counts separately. Unticking and
  re-ticking never pays again. Nothing inside the game creates notes.
- **All-done bonus: 10 coins**, once per day, when the last task planned for today is ticked. Trashed tasks don't count
  against it. Ticking past or future days never triggers it, and tasks added afterward don't undo it. There is no daily
  bonus note.
- Uncollected notes wait forever. Up to 12 show at once; the rest appear as spots free up.
- **Anything that earns coins must use up notes.** Planes are reusable, so without this they would print coins with no real
  tasks. Hence 1 note per parcel. Keep this rule when adding features.

## Collecting

- Tapping a note, or "Send Milo", sends him to fetch it. He carries up to 5 per trip and drops them at the door, where they
  join the stockpile. Tapping open ground makes him stroll there, unless he's on a trip.
- A note counts only once deposited. If the app closes mid-trip, the notes are back on the grass.

## What a note is worth

| Use | Coins per note |
|---|---|
| Recycle | 5 |
| Park (1 km, 1 kg) | 8 |
| Library (2 km, 2 kg) | 10 |
| Harbor (3 km, 2 kg) | 13 |
| Observatory (4 km, 3 kg) | 17 |
| Lighthouse island (6 km, 3 kg) | 22 |
| Big orders | 15 to 30 |

Flights take 2 minutes per km. Payments wait until collected, however late.

## Planes

- Folding a plane costs 3 notes. Planes come back from every flight and are kept forever.
- The shop holds 2 planes; each hangar (up to 3) holds 4 more. A flying plane keeps its space.
- The Plane Workshop unlocks upgrades. Each part has 3 levels, costing 20 coins + 1 note, 45 + 2, and 90 + 3.

| Part | Start | Level 1 | Level 2 | Level 3 |
|---|---|---|---|---|
| Cargo hold (parcels) | 1 | 2 | 3 | 4 |
| Frame (kg lifted) | 2 | 4 | 6 | 9 |
| Wings (km range) | 2 | 3 | 4 | 6 |
| Wax coat (flying time) | 100% | 80% | 65% | 50% |

- A load is limited by both the hold and the frame. The game picks the plane for everyday deliveries: the fullest load, then
  the plainest plane.
- Planes marked "in reserve" are skipped by everyday deliveries and the school order, and used for big orders.

## Orders

Orders never expire.

| Order | Parcels | Weight, distance | Pays | Arrives |
|---|---|---|---|---|
| Juno's crane | 1, her own (no note) | 1 kg, 1 km | 15 coins, 2 reputation | OPEN sign |
| Hill Street School | 10, over any number of flights | 1 kg, 2 km | 60 coins, 15 reputation | Second Counter |
| The mayor (big) | 4 at once | 1 kg, 2 km | 60 coins, 5 reputation | First hangar |
| Old Mill Bakery (big) | 5 at once | 2 kg, 3 km | 95 coins, 6 reputation | see below |
| Traveling circus (big) | 8 at once | 1 kg, 4 km | 170 coins, 8 reputation | |
| City museum (big) | 6 at once | 3 kg, 4 km | 160 coins, 9 reputation | |
| Lighthouse keepers (big) | 8 at once | 2 kg, 6 km | 240 coins, 12 reputation | |

Big orders need enough planes at home to take every parcel in one go. The next customer comes 5 delivered parcels after the last
one was served, and after the fifth it starts over with the mayor. The school's 50 little planes are packed 5 to a parcel.

## Story

Acts change only when a gate is bought. Scenes are in `src/game/logic/story.ts`. A gate's scene plays at once; the others play one
at a time, when Milo deposits notes or a flight is welcomed home. Scenes can be skipped. Buying a gate early skips what's left of
the act. "Next milestone" always shows the next gate and what's blocking it.

| Act | Begins with | Ends with | Extra condition for the ending gate |
|---|---|---|---|
| 1 The Empty Shop | New game | Plane Workshop | Crane delivered |
| 2 The Rival | Plane Workshop | Second Counter | – |
| 3 The Big Order | Second Counter | Paint Shop | School order finished |
| 4 The Paper Festival | Paint Shop | Factory Floor | All four festival scenes seen |
| 5 Endless | Factory Floor | – | – |

Reputation only accumulates for now (step 10 plans VIP customers).

## Cost overview, in finished tasks

"Recycling" turns every note into 5 coins. "Delivering" earns 10 a note, which any new plane can do at the library. Upgraded planes do
better. All-done bonuses (10 coins each) are not counted.

**Per act**, buying only what the story needs. From a simulated playthrough in `game.test.ts`, which fails if a price change makes
this table wrong.

| Act | Recycling | Delivering |
|---|---|---|
| 1 The Empty Shop | 13 | 11 |
| 2 The Rival | 22 | 13 |
| 3 The Big Order | 36 | 26 |
| 4 The Paper Festival | 95 | 55 |
| **Whole story** | **166** | **105** |

**Per purchase**

| Purchase | Coins + notes | Recycling | Delivering |
|---|---|---|---|
| OPEN sign | 15 | 3 | 3 (no planes yet) |
| Plane Workshop | 40 + 2 | 10 | 6 |
| Second Counter | 90 + 4 | 22 | 13 |
| Paint Shop | 160 + 6 | 38 | 22 |
| Factory Floor | 400 + 15 | 95 | 55 |
| Plane | 0 + 3 | 3 | 3 |
| Plane part, level 1 | 20 + 1 | 5 | 3 |
| Plane part, level 2 | 45 + 2 | 11 | 7 |
| Plane part, level 3 | 90 + 3 | 21 | 12 |
| Hangar | 60 + 3 | 15 | 9 |
| Second hangar | 120 + 5 | 29 | 17 |
| Third hangar | 200 + 8 | 48 | 28 |
| Flower pot | 12 | 3 | 2 |
| Bench | 25 + 1 | 6 | 4 |
| Street lamp | 40 + 1 | 9 | 5 |
| Striped awning | 60 + 2 | 14 | 8 |
| Ball | 10 | 2 | 1 |
| Food bowl | 15 | 3 | 2 |
| Cushion | 25 | 5 | 3 |
| Duck | 35 | 7 | 4 |
| Rabbit | 45 | 9 | 5 |
| Kennel | 50 | 10 | 5 |
| Cat | 60 | 12 | 6 |
| Dog | 75 | 15 | 8 |
| Tortoise | 90 | 18 | 9 |
| Parrot | 120 | 24 | 12 |

The whole pet shop is 525 coins: 105 tasks recycling, 53 delivering. Pets and their things need the OPEN sign, can be bought once
each, and change nothing but the view.
