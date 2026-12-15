# Integrations

| Integration | Build step | Status |
|---|---|---|
| Canvas LMS | 13 | Built; tested only against a pretend Canvas |
| Claude hub | 11 | Built, manual only (no sync) |
| Grad School PDFs | 12 | Built, local only |

## Canvas LMS

- **Needs from the user:** their school's Canvas address and a personal access token (Canvas → Account → Settings → New
  access token), typed into the Calendar tab's Canvas card. Stored only in this browser (`canvas` table). Some schools turn
  personal tokens off; then Canvas answers 401/403 and the card says so.
- **Or the calendar feed:** for schools that grey out tokens (the user's does), the private Calendar Feed address (Canvas →
  Calendar → Calendar Feed, `/feeds/calendars/user_….ics`). The pass-through fetches it without a token; `src/canvas/feed.ts`
  reads its VEVENTs (UIDs `event-assignment-N`, summaries "Name [Course]"). No submission status, so no auto-ticking.
  Items keep the same key either way (`origin#id`), so switching ways doesn't duplicate them.
- **How it works:** the page calls `/canvas-proxy/api/v1/…` on our own server. `src/canvas/proxy.ts`, run by the dev and
  preview servers (`vite.config.ts`), passes it to the https Canvas address the page names. GET and `/api/v1/` only, same-origin
  pages only, no redirects followed, nothing stored or logged. Reads `users/self/profile` (to check the token), active
  `courses`, and each course's `assignments` with `include[]=submission`, following Canvas's page links.
- **Stub:** a deployed (static) copy has no pass-through, and the card says sync needs `npm run dev`/`npm run preview`. To
  make it real there, deploy the same `canvasProxy()` as a small serverless function the user controls.
- **Not verified:** never run against a real Canvas. The first real sync may surface differences (e.g. courses that hide
  assignments are counted and skipped).

## Claude hub

- **Built:** a manual, local version (`src/claude/`). The user adds projects, chat links and snippets, and pastes things into
  an inbox. Nothing is fetched from claude.ai, and the tab says so.
- **Stub:** sync with claude.ai. It needs an official way to list a user's projects and chats; none is known to us as of
  step 11, and an Anthropic API key doesn't provide it. Links are only opened in a new tab.

## Grad School PDFs

- **Built:** PDFs are stored in IndexedDB (`paperFiles`) and drawn with `pdfjs-dist`, loaded only when a paper opens. Every PDF
  can also be opened in the browser's own viewer in a new tab.
- **No outside service.** pdf.js runs its worker from our own build; nothing is uploaded.
- **Follow-up:** highlighting selected text (needs pdf.js's text layer) and searching inside PDFs.
