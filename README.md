# Paper Trail

A hand-drawn personal dashboard for desktop and tablet. Finishing real tasks fuels a small game about Milo, a stick
figure running a paper shop. Everything is stored in your browser; there is no server or account.

All 14 build steps are done. What's stubbed or limited is listed below and in [docs/STATUS.md](docs/STATUS.md).

## How it fits together

Tick off a task on the Dashboard or Calendar and a sticky note drops into the game. Milo (you name the character when the
game starts) collects notes, folds them into paper planes, and flies deliveries for Paper Coins, which buy the next part of
the shop and the story. Notes only come from real tasks, so the game moves exactly as fast as your actual work.

The dashboard and the game never import each other's code. They talk through one small event bus
(`src/events/bus.ts`): a ticked task sends `task:completed`, and the game's bridge turns it into a note. See "Event bus" in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Setup

Needs Node 20.19+ or 22.12+.

```
npm install
npm run dev
```

Then open http://localhost:5173. `npm run check` runs lint, tests and a production build. The build goes to `dist/` and
works on any static host (without Canvas sync, see below).

### On a tablet

The built app installs like an app and then runs on its own, offline, with no computer: put it on Vercel (steps in
docs/INTEGRATIONS.md; any static https host also works, but only Vercel runs the Canvas pass-through for you), open it on the tablet, and choose **Add to Home Screen** (iPad, Safari's Share
menu) or **Install app** (Android, Chrome's menu). New versions download in the background and a notice offers to switch.
Your data starts empty there; move it over with a backup file. Installing and working offline need
https (or localhost), so they don't happen over the home-network address below.

To use the computer's copy from the tablet instead, start the server so other devices on your home network can reach it,
then open the "Network" address it prints on the tablet:

```
npm run dev -- --host
```

The layout switches to a bottom tab bar on narrow screens, everything can be tapped with a finger, handwritten notes work
with a pen, and the shop designer zooms with a pinch. Each device and each browser keeps **its own separate data**: what you
add on the tablet doesn't show on the computer.

### Your data

Everything lives in this browser's storage (IndexedDB) for this exact address, host and port together, which is why the port is fixed. Clearing the
browser's site data deletes it. **This device** on the Dashboard saves everything to one backup file (except the Canvas
connection) and restores it, here or on another device. It's also the way to move data between devices for now.

## Live vs. stubbed

| Feature | State |
|---|---|
| Tabs, sketch look, responsive and touch layout | Live |
| Dashboard | Live: task list, counts, and a view of the shop |
| Calendar | Live: month/week/day, flexible repeats, checkboxes |
| Unfinished | Live: past unticked tasks, and a Trash |
| Notes | Live: folders, previews, typing or handwriting, per-note styling |
| Game | Live: story, upgradeable planes, deliveries, walk-in buildings, shop designer, employees, factory lines, endless mode with a daily board, museum letters with quotes to pin on the Dashboard, and seasonal events |
| Claude | Live, by hand: projects, saved chats, an inbox that drags onto the calendar. No claude.ai sync |
| Jobs | Live: job applications with status, applied date, link, notes and history |
| Grad School | Live: papers in folders with tags and status, PDFs with highlights and margin notes |
| Canvas sync | Live while running `npm run dev` or `npm run preview`, with an access token or the calendar feed; not yet tried on a real school |
| Backup / export | Live: one file, on the Dashboard; no automatic sync between devices |
| Install and offline | Live in built copies (manifest, icons, offline cache, update notice); set up for Vercel, not deployed yet |

Progress: [docs/STATUS.md](docs/STATUS.md). Integration details: [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

## Canvas configuration

1. In Canvas, open **Account → Settings** and press **+ New access token**. Copy the token. If the button is greyed out,
   your school turns tokens off: open **Calendar** in Canvas instead, click **Calendar Feed** and copy that address.
2. In the app, open **Calendar**, then the **Canvas** card under the calendar. Choose the token or the calendar feed and
   paste it in. The app checks it with Canvas before saving, and keeps it only in this browser. Only the token way ticks off
   what you've submitted.
3. Press **Sync Canvas** whenever you want new assignments.

Run the app with `npm run dev` or `npm run preview`: their servers pass requests on to Canvas, which browsers can't call
directly. The copy on Vercel does the same with a small function, for any school on instructure.com (others are added with
`CANVAS_ORIGIN` in Vercel). On any other static host,
your own free Cloudflare Worker can do it instead (**Syncing without a computer** in the Canvas card). Steps for both
are in docs/INTEGRATIONS.md.

## Game layers and camera

The scene is SVG: a ground layer, then everything else drawn from back to front, with a camera that follows the character.
Roofs and near walls fade when the character walks into a building. The shop designer uses the same scene with the roof off. Details: "Isometric scene and camera" in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
