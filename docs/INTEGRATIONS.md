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
- **Hosted on Vercel (the user's choice; deployed at the user's own domain, not yet synced against a real Canvas):** `api/canvas-proxy.js` (built from
  `src/canvas/vercel.ts` by `npm run build:vercel`, committed) runs the same `canvasProxy()` rules as a Vercel function.
  `vercel.json` rewrites `/canvas-proxy/…` to it, so the page needs no setting. Since anyone can reach it, it
  talks only to Canvas: any `https://….instructure.com` school with no setup, plus schools with their own domain listed
  in the optional `CANVAS_ORIGIN` (comma-separated). Setup:
  1. Put the project in a private GitHub repository (or use Vercel's command-line tool).
  2. vercel.com → Add New → Project → import it. Vercel reads `vercel.json`; nothing to change.
  3. Only if a school's Canvas isn't on instructure.com: Project → Settings → Environment Variables:
     `CANVAS_ORIGIN` = that address, e.g. `https://canvas.school.edu` (comma-separate several). Redeploy.
  4. Settings → Domains: add a subdomain, e.g. `paper.example.com`, and follow Vercel's DNS instructions.
  5. On each tablet: open that address, install it, and connect Canvas in the Calendar tab's Canvas card. Data from the
     computer moves over with a backup file (Dashboard → This device).
- **Elsewhere without a computer (built, not set up; the Vercel function replaces it):** an installed copy on a tablet, or one on a static host, has
  no pass-through of its own. The user's own Cloudflare Worker (`src/canvas/worker.ts`, same `canvasProxy()` rules) does
  the job; the Canvas card's "Syncing without a computer" setting (`passThrough.ts`, kept in localStorage, never in
  backups) sends requests there with a key. Free plan: 100,000 requests a day; a sync is a handful. Setup:
  1. `npm run build:worker`, which writes `dist-worker/canvas-worker.js`.
  2. Make a free Cloudflare account. Workers & Pages → Create → Worker, name it (e.g. `paper-trail-canvas`), Deploy.
  3. Edit code: replace everything with the contents of `canvas-worker.js`, then Deploy.
  4. Settings → Variables and Secrets: `PASS_KEY` as a Secret (press "Make a key" in the app and copy it);
     `APP_ORIGIN`, the app's address(es), comma-separated, e.g. `https://you.github.io,http://localhost:5173`;
     `CANVAS_ORIGIN`, the school's Canvas address. Deploy.
  5. In the app on each device: Calendar → Canvas → "Syncing without a computer": the `….workers.dev` address and the
     same key → "Check it and save" (calls the Worker's `/check`).
  It stores and logs nothing, but the token or feed address does pass through Cloudflare's network.
- **Stub:** without a Worker, a static copy can't sync, and the card says what's needed.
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
