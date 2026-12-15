# Game design: as implemented

Only rules that exist in code. The requested design is in [SPEC.md](SPEC.md) under "GAME"; contradictions in it that need
an answer are in [STATUS.md](STATUS.md) under "Open questions". Planes, orders
and buildings are priced in `src/game/logic/catalog.ts`, furniture and other items in `src/game/logic/items.ts`.

| Area | Build step | Status |
|---|---|---|
| Core loop: collect, deposit, recycle, deliver, build | 4–5 | Built |
| Story acts and upgrade gates | 6 | Built |
| Plane upgrades, hangars, big-ticket customers | 6 (user request) | Built; replaces most of the spec's plane tree |
| Decorating: furniture, garden, pets, wallpaper, paint | 6–7 (user request) | Built, cosmetic |
| Building interiors | 7 | Built |
| Employees and wages | 8 | Built |
| Part stations, factory lines | 9 | Built; the spec's six plane tiers were dropped (DECISIONS) |
| Daily delivery board, VIPs, museum, journal, welcome back, seasonal events | 10 | Built |

## The main character

The game opens by asking for the shopkeeper's name (up to 16 letters), and won't start without one. Games begun before this
existed are asked once too. It can be changed later under Decorate, Outside. The docs and code say "Milo"; the player never sees that
name, and text shown to the player uses no pronouns for the character.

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

- Tapping a note, or "Send Milo", sends him to fetch it. He carries up to 5 per trip and carries them in through the shop's
  door, where they join the stockpile. Tapping open ground makes him stroll there, unless he's on a trip. Tapping a building
  sends him inside: its roof and near walls fade once he reaches the door.
- A note counts only once deposited. If the app closes mid-trip, the notes are back on the grass.
- Recycling happens at the green recycling bin outside, beside the shop's door wall (tile 10,9). Tap it and a small window
  pinned above the bin asks how many notes: arrows, typing, or All.

## What a note is worth

| Use | Coins per note |
|---|---|
| Recycle | 5 |
| Park (1 km, 1 kg) | 10 − 2 fuel = 8 |
| Library (2 km, 2 kg) | 14 − 4 = 10 |
| Harbor (3 km, 2 kg) | 19 − 6 = 13 |
| Observatory (4 km, 3 kg) | 25 − 8 = 17 |
| Vineyard (5 km, 2 kg) | 29 − 10 = 19 |
| Lighthouse island (6 km, 3 kg) | 34 − 12 = 22 |
| Mountain post (8 km, 4 kg) | 44 − 16 = 28 |
| Big orders | 15 to 30, fuel paid by the customer |

Those are for a plane without fuel or landing upgrades. Fuel is 2 coins per km per parcel and comes out of the payment, so a
delivery never costs coins up front and never loses money. Flights take 2 minutes per km. Payments wait until collected, however late.

## Planes

- Folding a plane costs 3 notes. It happens in the world, not from a menu: go into the shop and tap the folding table in the
  front corner (tile 9,9, inside at every shop size), and the character walks over and folds it. Furniture can't cover the
  table or wall off the spot in front of it. Planes come back from every flight and are kept forever.
- The shop holds 2 planes; each hangar (up to 3) holds 4 more. A flying plane keeps its space.
- The Plane Workshop unlocks upgrades. Six separate tracks of 5 levels, and every level changes the drawing of the plane
  (`scene/PlaneDrawing.tsx`). Prices by level: 20 coins + 1 note, 40 + 1, 70 + 2, 110 + 3, 170 + 4.

| Track | Start | 1 | 2 | 3 | 4 | 5 | What changes on the plane |
|---|---|---|---|---|---|---|---|
| Capacity (parcels) | 1 | 2 | 3 | 4 | 5 | 6 | Bigger hull, one hatch per parcel |
| Lift (kg) | 2 | 4 | 6 | 9 | 12 | 18 | Spine, keel, struts, second wing, ribs |
| Range (km) | 2 | 3 | 4 | 5 | 6 | 8 | Longer wings, winglets |
| Speed (flying time) | 100% | 80% | 65% | 50% | 40% | 30% | Nose, tail fins |
| Fuel efficiency (fuel burned) | 100% | 80% | 60% | 45% | 30% | 20% | Candle, rubber band, wind-up key, propellers, sun panel |
| Gentle landing (tips) | 0% | 5% | 10% | 15% | 20% | 25% | Skids, wheels, floats |

- Once there's a workshop, a plane's name, body color, trim color and marking can be changed for free.
- Upgrades and looks are done at the workbench inside the Plane Workshop: walk in, tap the bench, and a pinned window lets
  you pick a plane and switch between Upgrades and Look.
- A load is limited by both capacity and lift. The player sends a plane by tapping it where it's parked (on a pad, or in a
  hangar once inside): a window pinned above it lists orders, today's board and everyday trips, with that plane's load and
  pay. Orders use the tapped plane first and add others only if needed. The pilot (staff) still picks the plane that earns
  most, then the plainest one. The slowest plane in a group sets the flying time.
- Flights out show on a small board in the game window's top-left corner, with a button to welcome landed planes home.
- Planes marked "in reserve" (a switch in each plane's delivery window) are skipped by everyday deliveries and the school order, and used for big orders.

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

**Buying** happens at FOR SALE signs in the world (`SALE_SIGNS` in `world.ts`): one by the shop door for the shop's own
improvements (OPEN sign, awning, wider shop, back room), one on each empty lot for its building, and one across the side
street for the Factory Floor. A sign shows once what it sells can be built (its `needs` is bought), even if the story still
locks it, and disappears when there's nothing left on it. The next milestone's sign is yellow. Tapping a sign opens a window
pinned above it with each upgrade's price, what's missing, and Buy.

| Act | Begins with | Ends with | Extra condition for the ending gate |
|---|---|---|---|
| 1 The Empty Shop | New game | Plane Workshop | Crane delivered |
| 2 The Rival | Plane Workshop | Second Counter | – |
| 3 The Big Order | Second Counter | Paint Shop | School order finished |
| 4 The Paper Festival | Paint Shop | Factory Floor | All four festival scenes seen |
| 5 Endless | Factory Floor | – | – |

Reputation brings VIP customers in endless mode (below).

## Decorating

"Decorate" (after the OPEN sign) takes the roof off. Items are dragged, or chosen and then tapped or moved with the arrow keys
to where they should go. They can be turned, recolored, packed away and put out again, all for free. Buying puts an item
at the first free spot.

- Furniture may stand outdoors and garden things indoors. Wall items need one of the shop's two back walls. Rugs and other flat
  things can be walked on and go under furniture.
- An item is refused if it overlaps another, covers a doorway, a spot where notes land or ground kept for buildings, or leaves
  Milo no way to reach a note or a door.
- There is one of each pet; everything else can be bought again, up to 200 items in all.
- Wallpapers and floors are bought once and can then be switched freely. Indoor colors are free. The outside (walls, roof, door, awning)
  can be painted for free once the Paint Shop is bought. The shop can be named at any time.
- The shop starts at 5 × 5 tiles. "Wider shop" and "Back room" each add two rows, toward the back, so nothing has to move.

## Employees

The Plane Workshop puts a hiring board on the shop's wall and a Staff card in the side panel. There is one of each job. Rules are in
`src/game/logic/staff.ts`. Tapping the hiring board (from outside) opens a pinned window to hire and to put anyone on or off
duty; it's the only way back on duty, since people off duty go home. Tapping someone at work opens a window that follows
them as they walk, with their status, how they do their job, name and color. The Staff card only lists who works here.

| Job | Hire | Wage a day | Needs | What they do | Choices |
|---|---|---|---|---|---|
| Runner | 60 | 3 | Plane Workshop | Brings in a note every 12 seconds, one at a time | – |
| Folder | 80 | 3 | Plane Workshop | Recycles a share of notes as they come in. Older notes are left alone | 1 in 4, half, or all |
| Plane maker | 110 | 4 | Second Counter | Folds a plane every 30 seconds until every space is full | – |
| Pilot | 160 | 6 | Second Counter | Collects payments and sends planes | Where to fly (or the best paying trip); whether to fly orders |
| Painter | 100 | 3 | Paint Shop | Paints the buildings design mode can't, about 5 minutes each. Cosmetic | Bright, soft, earthy, or the shop's own colors |

- Everyone has an on-duty switch, a name and a color. "Notes the staff leave for you" (5 at first) is never touched by the folder,
  plane maker or pilot. Wages and hiring cost coins only.
- **Wages:** paid at each person's first piece of work of the day. No work, a day off, or a day the app isn't opened costs nothing.
  Without enough coins they wait, and start again once there are. Debt never builds up.
- They work on any tab while the app is open and visible, and don't catch up on time away.
- They follow the same rules as the player, so every coin they earn still uses up a note. The runner leaves notes Milo is fetching.
- The pilot spares planes in reserve from everyday trips. With orders on, the pilot stops everyday trips while a big order is waiting that
  the fleet could carry.
- Buying, upgrading planes and the story are always left to the player.

## Endless mode

Opens with the Factory Floor (act 5). Rules are in `src/game/logic/endless.ts`.

- **Today's board** (in a parked plane's window): three customers a day at three different destinations, the same all day and new each day.
  Each wants 3 to 8 parcels, over as many flights as needed, and pays 30% to 100% over the usual fare. Fuel and tips work as for
  any trip, and every parcel costs a note. Whatever isn't sent by midnight is simply gone; nothing is owed.
- **VIPs:** at 60 reputation the last job each day is a VIP, and at 200 the last two. They pay half again and give three times the
  reputation.
- The pilot, set to "wherever pays best", flies the best-paying board job first.

## Welcome back

On the first visit of each day with notes waiting, a card offers to bring every waiting note in at once, however many there are,
or to leave them to fetch. It never makes notes or coins (DECISIONS).

## Museum and journal

The museum stays a side card. At its top are **letters**: 12 real-life achievements (`logic/letters.ts`), for finished tasks
(1, 10, 25, 50, 100, 250, 500, 1000) and days with everything done (1, 7, 30, 100), counted from the rewards table, so work
done before letters existed counts too. Each brings a letter on stationery with a stamp and wax seal, carrying a quote.
Quotes come from the user and go to letters in the order they arrive; a letter with no quote yet says so and fills in when one
is added. A new letter waits sealed (a banner over the game says one arrived) until it's opened. Any opened letter can be pinned
to the Dashboard, one at a time. Letters earn nothing in the game.

Below them, 15 milestones (`logic/museum.ts`) show as small paper dioramas, each dated the day it was first reached; ones not
yet reached show a question mark. Below that, "The story so far" lets every scene already seen be read again, act by act.

## Seasonal events

They come back on the same dates every year and only sell decorations, which stay forever once bought (`logic/events.ts`). During
one, a card says what's on and the Decorate catalog gets an aisle for it.

| Event | Dates | Items (coins) |
|---|---|---|
| Winter Lights | Dec 1 – Jan 6 | Paper fir tree 60, Paper snowman 45 |
| Kite Days | Mar 20 – Apr 20 | Kite on a post 50, Paper tulips 35 |
| Seaside Summer | Jul 1 – Aug 15 | Beach umbrella 55, Sandcastle 40 |
| Leaf Fall | Oct 1 – Nov 10 | Pumpkins 40, Leaf pile 25 |

## Machines

Machines come with the Second Counter. Rules are in `src/game/logic/factory.ts`. Part stations are bought and set in the
Stations tab of the workbench window; factory lines in a window over the Factory Floor (tap it); the notes and coins they leave
alone are on the HIRING board. The "Machines" side card only says where these are. Machines never fold or upgrade
without notes, and they pay the same kind of prices as the player.

- **Part stations** (90 coins and 4 notes each; one per upgrade track) sit on the workshop bench. Each keeps that track of every
  plane up to a chosen level (1 when bought), at the usual price. The plane maker runs them, one upgrade per 30 seconds, once
  every space has a plane. Without a plane maker on duty they're idle. The lowest levels go first, so planes improve evenly.
- **Factory lines** (after the Factory Floor; the first costs 240 coins and 10 notes, the second 400 and 16) show as conveyors
  outside the factory. Each has a design: a level for every track. Every 15 seconds it does one step: upgrade one of its planes toward
  the design, or, when they're all done and there's a free space, fold a new plane (3 notes). Its upgrades cost a quarter fewer
  coins, and the same notes. It can upgrade only the planes it folded (the default) or every plane. No staff or wages.
- **Savings:** staff and machines never use the last 5 notes or 50 coins, both changeable. Wages are paid regardless.

## Cost overview, in finished tasks

"Recycling" turns every note into 5 coins. "Delivering" earns 10 a note, which any new plane can do at the library. Upgraded planes do
better. All-done bonuses (10 coins each) are not counted.

**Per act**, buying only what the story needs. From a simulated playthrough in `game.test.ts`, which fails if a price change makes
this table wrong.

| Act | Recycling | Delivering |
|---|---|---|
| 1 The Empty Shop | 18 | 14 |
| 2 The Rival | 29 | 17 |
| 3 The Big Order | 48 | 33 |
| 4 The Paper Festival | 124 | 72 |
| **Whole story** | **219** | **136** |

**Per purchase**

| Purchase | Coins + notes | Recycling | Delivering |
|---|---|---|---|
| OPEN sign | 20 | 4 | 2 |
| Plane Workshop | 55 + 3 | 14 | 9 |
| Second Counter | 120 + 5 | 29 | 17 |
| Paint Shop | 210 + 8 | 50 | 29 |
| Factory Floor | 520 + 20 | 124 | 72 |
| Hangar | 80 + 4 | 20 | 12 |
| Second hangar | 155 + 6 | 37 | 22 |
| Third hangar | 260 + 10 | 62 | 36 |
| Wider shop | 90 + 4 | 22 | 13 |
| Back room | 160 + 6 | 38 | 22 |
| Striped awning | 80 + 2 | 18 | 10 |
| Plane | 0 + 3 | 3 | 3 |
| Plane part, level 1 | 20 + 1 | 5 | 3 |
| Plane part, level 2 | 40 + 1 | 9 | 5 |
| Plane part, level 3 | 70 + 2 | 16 | 9 |
| Plane part, level 4 | 110 + 3 | 25 | 14 |
| Plane part, level 5 | 170 + 4 | 38 | 21 |

One plane with every track at level 5 takes 2,460 coins and 66 notes: 558 tasks recycling, 312 delivering, and less with the
better-paying destinations it unlocks along the way.

**Staff.** None are needed for the story.

| Job | Hire: recycling | Hire: delivering | Wage: recycling | Wage: delivering |
|---|---|---|---|---|
| Runner | 12 | 6 | 0.6 a day | 0.3 a day |
| Folder | 16 | 8 | 0.6 | 0.3 |
| Plane maker | 22 | 11 | 0.8 | 0.4 |
| Pilot | 32 | 16 | 1.2 | 0.6 |
| Painter | 20 | 10 | 0.6 | 0.3 |
| **All five** | **102** | **51** | **3.8** | **1.9** |

**Machines.** None are needed for the story.

| Machine | Coins + notes | Recycling | Delivering |
|---|---|---|---|
| Part station (each of 6) | 90 + 4 | 22 | 13 |
| All six part stations | 540 + 24 | 132 | 78 |
| First factory line | 240 + 10 | 58 | 34 |
| Second factory line | 400 + 16 | 96 | 56 |

**Things to place**, in coins. Divide by 5 for tasks when recycling, by 10 when delivering. None are needed for the story.

| Group | Prices |
|---|---|
| Furniture | Counter 35, Cash desk 40, Small table 18, Long table 32, Chair 10, Stool 8, Armchair 28, Sofa 50, Bookshelf 45, Paper rack 36, Writing desk 38, Cabinet 26, Crate 8, Stack of paper 6, Floor lamp 24, Big plant 18, Globe 38, Stove 65, Grandfather clock 85, Piano 150 |
| Rugs | Doormat 8, Runner 20, Round rug 30, Big rug 48 |
| On the wall | Poster 10, Framed plane 18, Wall clock 22, Lantern 16, Shelf 20, Window 26, Pennants 14, Town map 30 |
| Garden | Flower pot 15, Bush 8, Hedge 8, Fence 5, Tree 28, Flower bed 22, Stepping stone 3, Bench 35, Street lamp 55, Mailbox 30, Signpost 16, Birdbath 38, Picnic table 55, Pond 110, Fountain 190, Paper crane statue 250 |
| Pets | Duck 45, Rabbit 55, Cat 75, Dog 95, Tortoise 115, Parrot 150 |
| Pet things | Ball 12, Food bowl 18, Cushion 30, Kennel 65 |
| Wallpapers | Stripes 25, Dots 25, Checks 30, Wood panels 35, Leaves 40, Bricks 40, Stars 45 |
| Floors | Planks 30, Tiles 35, Checkerboard 40, Flagstones 45, Herringbone 55 |
