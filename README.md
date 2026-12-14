# Paper Trail

A hand-drawn personal dashboard for desktop and tablet. Finishing real tasks fuels a small game about Milo, a stick
figure running a paper shop. Everything is stored in your browser; there is no server or account.

**Early days:** only the app shell exists so far.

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
| Dashboard | Layout only, no data |
| Calendar, Notes, Claude, Grad School, Game | Placeholder |
| Canvas sync | Not built |

Progress: [docs/STATUS.md](docs/STATUS.md). Integration details: [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md).

## Canvas configuration

Not built yet. It will ask for your Canvas URL and access token inside the app and keep them in your browser.

## Game layers and camera

Not built yet. The planned design is in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#isometric-scene-and-camera-planned-steps-4-and-7).
