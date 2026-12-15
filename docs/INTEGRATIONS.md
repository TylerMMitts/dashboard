# Integrations

| Integration | Build step | Status |
|---|---|---|
| Canvas LMS | 13 | Not yet implemented |
| Claude hub | 11 | Built, manual only (no sync) |
| Grad School PDFs | 12 | Built, local only |

## Canvas LMS

- **Needs from the user:** their school's Canvas URL and a personal access token, stored only in this browser. Some schools
  disable personal tokens, so check this early.
- **Expected obstacle:** Canvas's API generally doesn't allow calls straight from another site's web page (CORS). Plan for
  a proxy: Vite's dev server locally, and a small serverless function once deployed. The token would pass through that
  proxy, so the user must control it and it must not log tokens. Verify against the user's school before building.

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
