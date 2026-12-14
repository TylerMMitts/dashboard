# Decision log

Append-only. Never rewrite an entry; add a new one that names the entry it replaces.

## 2026-12-14 — Keep the original brief verbatim in docs/SPEC.md

**Context:** Future sessions have no memory of the conversation, and the requested docs cover what is built, not everything
that was asked for.
**Decision:** Store the brief unedited in `docs/SPEC.md`, one file beyond the requested set.
**Consequences:** Other docs link to it instead of repeating it. Later requirement changes are logged here and in the
changelog, and win over the spec.

## 2026-12-14 — React + TypeScript + Vite + Tailwind, TypeScript held at 6.0

**Context:** The stack was specified. TypeScript 7.0 is current, but `typescript-eslint` 8.76 only supports `<6.1.0`.
**Decision:** Use current versions of everything except TypeScript, pinned to `~6.0`. Dev tools: Vitest (shares Vite's
config), ESLint with the TypeScript and React-hooks rules.
**Consequences:** Revisit the pin when `typescript-eslint` supports 7.

## 2026-12-14 — Install each dependency in the step that first uses it

**Context:** The spec names Zustand, Dexie, Framer Motion, a calendar library and PDF rendering, and asks for minimal,
justified dependencies.
**Decision:** Step 1's only runtime dependencies are React and two fonts. Others arrive with their feature.
**Consequences:** Each library gets a decision entry once it's really needed. Candidates are listed in STATUS.

## 2026-12-14 — Hash-based tabs without a router library

**Context:** Six flat tabs need working links and back/forward, on any static host.
**Decision:** Read the active tab from `location.hash` with a small hook, and build with relative asset paths.
**Consequences:** No server rewrite rules and no router dependency. Reconsider if nested routes become complicated.

## 2026-12-14 — Fonts bundled from npm: Patrick Hand and Caveat Brush

**Context:** The hand-drawn look depends on its fonts, and the app should work offline without contacting a font CDN.
**Decision:** Use `@fontsource/patrick-hand` for text and `@fontsource/caveat-brush` for headings.
**Consequences:** Fonts ship with the build. Step 3 adds the notebook fonts for notes.

## 2026-12-14 — Sketch look from plain CSS, not a drawing library or SVG displacement filters

**Context:** Wobbly borders could come from rough.js, SVG displacement filters, or uneven border radii.
**Decision:** Uneven `border-radius` with a second offset outline. The grain is an inline SVG noise tile.
**Consequences:** No dependency, and text stays crisp. Every card wobbles the same way, which is acceptable.

## 2026-12-14 — SVG for the isometric scene

**Context:** The spec asks for whichever of SVG or Canvas 2D is simpler to maintain. The world is small (a street, a few
buildings, dozens of notes), mostly linework, with fading roofs and tappable objects.
**Decision:** SVG rendered by React, with game logic kept in plain TypeScript.
**Consequences:** Fades, hit-testing and sharp scaling come built in. Per-frame movement should update transforms directly
rather than re-render React. If the late-game factory gets too heavy, only the renderer needs replacing.
