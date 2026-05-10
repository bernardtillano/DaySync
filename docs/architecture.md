# DaySync — Architecture Notes

## Big picture

```
                                                                            ┌──────────────────────────┐
                                                                            │   React frontend (CRA)   │
                                                                            │  ─────────────────────   │
   ┌──────────────────────────┐                                             │  ExpensePanel  ◀──┐      │
   │  Navy Federal CSV upload │──┐                                          │  PasscodeLock     │      │
   └──────────────────────────┘  │                                          │  CalendarPanel ◀─┐│      │
                                 ▼                                          └──────────────────┼┼──────┘
                          ┌────────────┐                                                       ││
                          │   Flask    │─── /api/transactions, /api/summary  ───────────────── ┘│
                          │  backend   │                                                        │
                          └─────┬──────┘─── /api/calendar/events ────────────────────────────── ┘
                                │
                          ┌─────▼──────┐         ┌──────────────────────────┐
                          │   SQLite   │         │   Google Calendar API    │
                          │  daysync.db│         │   (read-only OAuth)      │
                          └────────────┘         └──────────────────────────┘
```

Backend serves JSON under `/api/*`. CRA's dev proxy forwards requests from
`localhost:3000` to `localhost:5000`. In production on the Pi, the Flask
process serves the React static build directly (Phase 4 — not done yet).

## Data flow: CSV import

1. Browser POSTs the CSV as multipart `file=` to `/api/transactions/upload`.
2. `csv_import.parse_csv` decodes UTF-8, autodetects column names
   (`Transaction Date`, `Posting Date`, `Description`, `Amount`,
   `Credit Debit Indicator`, `Category`).
3. For each row:
   - Dates are normalized to `YYYY-MM-DD`.
   - Amounts are sign-flipped: debits become negative.
   - A SHA-256 fingerprint of `(tx_date, posting_date, description, amount)`
     is computed.
4. `insert_rows` uses `INSERT OR IGNORE` on the unique `fingerprint` column —
   so re-uploading the same export inserts 0 rows.

## Data flow: Google Calendar

```
[browser]  GET /api/calendar/auth
              │
              ▼ JSON {redirect_url: ...}
[browser]  window.location = redirect_url
              │
              ▼ user grants consent
[Google]   redirects to /api/calendar/callback?code=...
              │
              ▼ exchange code for token
[Flask]    save token → backend/calendar_token.json
              │
              ▼ HTTP 302
[browser]  → /?calendar=connected  → CalendarPanel re-fetches events
```

The token is single-file because DaySync is single-user. On each
`/api/calendar/events` call the backend loads the token, transparently
refreshes it if expired, and queries `events.list` on the primary calendar.

## Lock state

`App.js` holds `unlocked` boolean. While unlocked, mouse/key activity bumps
an auto-lock timer (`AUTO_LOCK_SECONDS`, default 5 min). The calendar panel
stays visible in the locked state — only finances are hidden, since spending
data is the sensitive part for someone glancing at the screen.

## Theming

CSS variables (`--bg`, `--ink`, `--accent`, …) live on `:root`. Adding the
class `theme-dark` to `<body>` swaps the whole palette. Toggle is in the
lower-right corner of the screen and persists to `localStorage`.
