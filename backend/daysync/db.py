"""SQLite helpers and schema initialization.

We keep things simple: one connection per request, stored on flask.g, returning
rows as dict-like sqlite3.Row objects.
"""
from __future__ import annotations

import sqlite3
from pathlib import Path

from flask import Flask, current_app, g


SCHEMA = """
CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    posting_date  TEXT NOT NULL,          -- YYYY-MM-DD, when the bank posted it
    transaction_date TEXT NOT NULL,       -- YYYY-MM-DD, when the purchase happened
    description   TEXT NOT NULL,
    amount        REAL NOT NULL,          -- negative for debits, positive for credits
    category      TEXT,                   -- nullable until user picks one
    is_debit      INTEGER NOT NULL,       -- 1 if debit, 0 if credit
    fingerprint   TEXT NOT NULL UNIQUE,   -- used for dedupe across re-imports
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_transactions_tx_date
    ON transactions(transaction_date);

CREATE INDEX IF NOT EXISTS idx_transactions_category
    ON transactions(category);

CREATE TABLE IF NOT EXISTS categories (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    name  TEXT NOT NULL UNIQUE
);
"""

DEFAULT_CATEGORIES = [
    "Groceries",
    "Restaurants",
    "Gas",
    "Utilities",
    "Rent",
    "Shopping",
    "Entertainment",
    "Travel",
    "Health",
    "Subscriptions",
    "Income",
    "Transfer",
    "Other",
]


def get_db() -> sqlite3.Connection:
    if "db" not in g:
        conn = sqlite3.connect(
            current_app.config["DATABASE"],
            detect_types=sqlite3.PARSE_DECLTYPES,
        )
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        g.db = conn
    return g.db


def close_db(_exc: BaseException | None = None) -> None:
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db(app: Flask) -> None:
    Path(app.config["DATABASE"]).parent.mkdir(parents=True, exist_ok=True)
    with app.app_context():
        conn = get_db()
        conn.executescript(SCHEMA)
        for name in DEFAULT_CATEGORIES:
            conn.execute(
                "INSERT OR IGNORE INTO categories (name) VALUES (?)", (name,)
            )
        conn.commit()
        close_db()
    app.teardown_appcontext(close_db)
