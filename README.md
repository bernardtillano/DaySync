# DaySync

A personal heads-up display for a wall-mounted 20" landscape monitor: expenses
on the left, Google Calendar on the right. Backed by a Flask + SQLite
backend; rendered by a React frontend; deployable to a Raspberry Pi 4B.

> "Glance before you leave" dashboard. Look at it in the morning to see what's
> on your schedule and how your spending is trending, without opening any apps.

## Repo layout

```
.
├── backend/         Flask app, SQLite DB, Google Calendar OAuth
│   ├── daysync/
│   │   ├── __init__.py            Flask app factory
│   │   ├── db.py                  SQLite schema + connection helpers
│   │   ├── csv_import.py          Navy Federal CSV parser
│   │   ├── google_calendar.py     OAuth + events API wrapper
│   │   └── routes/                Blueprints: health, summary, transactions, calendar
│   ├── requirements.txt
│   ├── run.py                     Dev entry point
│   └── .env.example               Copy to .env and fill in
└── frontend/        React app (CRA-style, react-scripts)
    ├── public/index.html
    ├── package.json
    └── src/
        ├── App.js                 Two-pane shell, lock state, dark mode
        ├── api.js                 Fetch wrapper for /api
        └── components/
            ├── PasscodeLock/      4-digit keypad
            ├── ExpensePanel/      Cards + donut + uncategorized list
            └── CalendarPanel/     Month / Week / Day views + sidebar
```

## Architecture

```
[Navy Federal CSV upload] ─┐
                           ├─► [Flask backend] ─► [SQLite DB] ─► [React frontend on 20" monitor]
[Google Calendar API]     ─┘
```

The same React app is reachable from a phone or laptop on the LAN, so the
wall monitor itself never needs a touchscreen.

## Database schema

`transactions`

| column           | type    | notes                                                    |
| ---------------- | ------- | -------------------------------------------------------- |
| `id`             | INTEGER | primary key                                              |
| `posting_date`   | TEXT    | `YYYY-MM-DD`, when the bank processed                    |
| `transaction_date` | TEXT  | `YYYY-MM-DD`, when the purchase happened (display field) |
| `description`    | TEXT    | merchant / memo                                          |
| `amount`         | REAL    | signed: negative for debits, positive for credits        |
| `category`       | TEXT    | nullable until manually assigned                         |
| `is_debit`       | INTEGER | 1 = debit, 0 = credit                                    |
| `fingerprint`    | TEXT    | SHA-256 of date+desc+amount, used for dedupe             |
| `created_at`     | TEXT    | inserted-at timestamp                                    |

`categories` is a flat list of names used to populate the manual-override
dropdown.

## REST API

| Method | Path                                | Purpose                                    |
| ------ | ----------------------------------- | ------------------------------------------ |
| GET    | `/api/health`                       | Liveness check                             |
| GET    | `/api/summary?month=YYYY-MM&top=5`  | Totals + top categories for the donut      |
| GET    | `/api/transactions?month=...`       | List transactions (filter by month/cat)    |
| PATCH  | `/api/transactions/<id>`            | Update category for one row                |
| POST   | `/api/transactions/upload`          | Upload a Navy Federal CSV (multipart)      |
| GET    | `/api/categories`                   | List valid category names                  |
| GET    | `/api/calendar/auth`                | Returns Google OAuth redirect URL          |
| GET    | `/api/calendar/callback`            | OAuth callback handler                     |
| GET    | `/api/calendar/status`              | Whether a calendar token is stored & valid |
| GET    | `/api/calendar/events?start=&end=`  | Fetch events for a window                  |

## Running locally (Windows / PowerShell)

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# edit .env: paste GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET from Google Cloud
python run.py
```

Backend listens on `http://localhost:5000`.

### 2. Frontend

```powershell
cd frontend
npm install
npm start
```

CRA's `proxy` field forwards `/api/*` from the React dev server (3000) to the
Flask backend (5000), so you don't need to set any URL.

Default passcode is `1234` (defined at the top of `frontend/src/App.js` — change
it before deploying anywhere reachable).

### 3. Google Calendar OAuth

1. Go to **Google Cloud Console → APIs & Services → Library** and enable the
   **Google Calendar API**.
2. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
3. Choose application type **Web application**.
4. Add `http://localhost:5000/api/calendar/callback` to the **Authorized
   redirect URIs**.
5. Copy the **Client ID** and **Client Secret** into `backend/.env`.
6. On the **OAuth consent screen**, add yourself under **Test users**. The
   app stays in "Testing" status — that's fine for personal use.
7. Click **Connect Google Calendar** in the dashboard. After granting access
   Google bounces you back to `http://localhost:3000/?calendar=connected` and
   the token is persisted at `backend/calendar_token.json`.

## Importing transactions (Navy Federal)

1. Log into Navy Federal online banking.
2. **Statements → Export** for the account and date range you want.
3. Save the CSV file.
4. In the dashboard, click the upload icon in the expense panel header.
5. Pick the file. The importer parses dates, flips the sign on debits, and
   dedupes against existing rows by SHA-256 fingerprint, so re-uploading the
   same file is safe.

Uncategorized rows show up in the "Needs a category" section below the donut
chart, with a dropdown for manual assignment.

## Build phases (status)

- [x] **Phase 1 — Foundation**: venv, Flask scaffolding, `/api/health`, CRA-style
      frontend, README + architecture, schema.
- [x] **Phase 2 — Frontend build**: ExpensePanel (cards, donut, upload,
      uncategorized list), PasscodeLock (4-digit + keyboard input + shake on
      miss), CalendarPanel (Month/Week/Day + Today/Tomorrow sidebar),
      Google OAuth wired end to end.
- [x] **Phase 3 — Polish**: dark mode toggle (lower-right), auto-lock timeout
      (5 min, configurable via `AUTO_LOCK_SECONDS` in `App.js`), manual
      category dropdown on uncategorized rows, mobile-responsive (stacks at
      820px, sidebar collapses at 1024px).
- [ ] **Phase 4 — Deploy to Pi**: Docker, autostart, monitor wiring.

## Why no local LLM?

An earlier plan had Ollama on the Pi categorizing transactions. Scrapped —
4 GB RAM isn't enough to run a useful model at a tolerable speed, and Navy
Federal's CSV export already includes a `Category` column. Anything that
imports without one is handled with a manual dropdown in the UI.

## Future

- Replace CSV upload with Plaid Limited Production (200 free calls / month).
- More widgets on the right pane (weather, transit, etc.).
