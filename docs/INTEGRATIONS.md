# Integrations

| Integration | Build step | Status |
|---|---|---|
| Canvas LMS | 13 | Not yet implemented |
| Claude hub | 11 | Not yet implemented |
| Grad School PDFs | 12 | Not yet implemented |

## Canvas LMS

- **Needs from the user:** their school's Canvas URL and a personal access token, stored only in this browser. Some schools
  disable personal tokens, so check this early.
- **Expected obstacle:** Canvas's API generally doesn't allow calls straight from another site's web page (CORS). Plan for
  a proxy: Vite's dev server locally, and a small serverless function once deployed. The token would pass through that
  proxy, so the user must control it and it must not log tokens. Verify against the user's school before building.

## Claude hub

- **Plan:** a manual, local version. The user adds projects and pastes chat links or snippets.
- **To make it real:** an official way to list a user's claude.ai projects and chats. None is known to us; check again at
  step 11. An Anthropic API key doesn't provide this.

## Grad School PDFs

- **Plan:** store PDF files in IndexedDB and display them with `react-pdf` if practical; otherwise metadata, notes and an
  external viewer link.
- **No outside service needed.** Highlighting on the page is the uncertain part and may become a follow-up.
