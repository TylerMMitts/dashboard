# Paper Trail

A hand-drawn personal dashboard for desktop and tablet. Finishing real tasks fuels a small game about Milo, a stick
figure running a paper shop. Everything is stored in your browser; there is no server or account.

**Early days:** the calendar, task list, notes and the basic game loop work. So do the story, walk-in
buildings, the shop designer, employees, factory lines and endless mode, a Claude tab kept by hand, a Grad School tab for papers, and Canvas sync. Final polish comes next.

## Setup

Needs Node 20.19+ or 22.12+.

```
npm install
npm run dev
```

Then open http://localhost:5173. `npm run check` runs lint, tests and a production build. The build goes to `dist/` and
works on any static host.

## Live vs. stubbed

| Feature | State |
|---|---|
| Tabs, sketch look, responsive layout | Live |
| Dashboard | Live: task list, counts, and a view of the shop |
| Calendar | Live: month/week/day, flexible repeats, checkboxes |
| Unfinished | Live: past unticked tasks, and a Trash |
| Notes | Live: folders, previews, typing or handwriting, per-note styling |
| Game | Live: story, upgradeable planes, deliveries, walk-in buildings, shop designer, employees, factory lines, endless mode with a daily board, museum and seasonal events |
| Claude | Live, by hand: projects, saved chats, an inbox that drags onto the calendar. No claude.ai sync |
| Grad School | Live: papers in folders with tags and status, PDFs with highlights and margin notes |
| Canvas sync | Live while running `npm run dev` or `npm run preview`; not yet tried on a real school |

Progress: [docs/STATUS.md](docs/STATUS.md). Integration details: [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

## Canvas configuration

1. In Canvas, open **Account → Settings** and press **+ New access token**. Copy the token. If the button is greyed out,
   your school turns tokens off: open **Calendar** in Canvas instead, click **Calendar Feed** and copy that address.
2. In the app, open **Calendar**, then the **Canvas** card under the calendar. Choose the token or the calendar feed and
   paste it in. The app checks it with Canvas before saving, and keeps it only in this browser. Only the token way ticks off
   what you've submitted.
3. Press **Sync Canvas** whenever you want new assignments.

Run the app with `npm run dev` or `npm run preview`: their servers pass requests on to Canvas, which browsers can't call
directly. A copy on a static host can't sync (see docs/INTEGRATIONS.md).

## Game layers and camera

The scene is SVG: a ground layer, then everything else drawn from back to front, with a camera that follows Milo. Roofs and near
walls fade when he walks into a building. Details: "Isometric scene and camera" in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
