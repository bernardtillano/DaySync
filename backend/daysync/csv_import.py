"""Navy Federal CSV importer.

Navy Federal's transaction export has these columns (as of 2026):
    Transaction Date, Posting Date, Description, Memo, Amount,
    Credit Debit Indicator, Balance, Check Number, Fees

The bank stores every Amount as a positive number and uses
``Credit Debit Indicator`` (``Credit`` or ``Debit``) to indicate direction.
We flip the sign on debits so spent money is negative in the DB.

Each row gets a deterministic fingerprint so re-uploading the same CSV does
not double-count transactions.
"""
from __future__ import annotations

import csv
import hashlib
import io
from dataclasses import dataclass
from datetime import datetime
from typing import Iterable


@dataclass
class ParsedRow:
    transaction_date: str  # YYYY-MM-DD
    posting_date: str      # YYYY-MM-DD
    description: str
    amount: float          # signed: debits negative, credits positive
    is_debit: int          # 1 or 0
    category: str | None
    fingerprint: str


def _norm_date(value: str) -> str:
    value = (value or "").strip()
    if not value:
        raise ValueError("empty date")
    for fmt in ("%m/%d/%Y", "%Y-%m-%d", "%m/%d/%y", "%m-%d-%Y"):
        try:
            return datetime.strptime(value, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    raise ValueError(f"unrecognized date format: {value!r}")


def _norm_amount(value: str) -> float:
    cleaned = (value or "").replace("$", "").replace(",", "").strip()
    if cleaned in ("", "-"):
        return 0.0
    return float(cleaned)


def _fingerprint(*parts: str) -> str:
    raw = "|".join(parts).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def _find_column(header_row: list[str], *aliases: str) -> str | None:
    """Look up a column name in the header, case-insensitively."""
    lookup = {h.strip().lower(): h for h in header_row}
    for alias in aliases:
        key = alias.lower()
        if key in lookup:
            return lookup[key]
    return None


def parse_csv(file_bytes: bytes) -> tuple[list[ParsedRow], list[str]]:
    """Return (rows, warnings)."""
    text = file_bytes.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        return [], ["CSV had no header row."]

    header = list(reader.fieldnames)
    col_tx_date = _find_column(header, "Transaction Date", "Date")
    col_post_date = _find_column(header, "Posting Date", "Post Date") or col_tx_date
    col_desc = _find_column(header, "Description", "Memo", "Payee")
    col_amount = _find_column(header, "Amount")
    col_indicator = _find_column(header, "Credit Debit Indicator", "Transaction Type")
    col_category = _find_column(header, "Category")

    missing = [
        name
        for name, col in [
            ("Transaction Date", col_tx_date),
            ("Description", col_desc),
            ("Amount", col_amount),
        ]
        if col is None
    ]
    if missing:
        return [], [f"Missing required column(s): {', '.join(missing)}"]

    rows: list[ParsedRow] = []
    warnings: list[str] = []

    for line_no, raw in enumerate(reader, start=2):
        try:
            tx_date = _norm_date(raw.get(col_tx_date, ""))
            post_date = (
                _norm_date(raw.get(col_post_date, "")) if col_post_date else tx_date
            )
            description = (raw.get(col_desc, "") or "").strip()
            amount_raw = _norm_amount(raw.get(col_amount, ""))

            indicator_val = (
                (raw.get(col_indicator, "") or "").strip().lower()
                if col_indicator
                else ""
            )
            if indicator_val:
                is_debit = 1 if indicator_val.startswith("debit") else 0
            else:
                is_debit = 1 if amount_raw < 0 else 0

            signed_amount = (
                -abs(amount_raw) if is_debit else abs(amount_raw)
            )
            category = (raw.get(col_category, "") or "").strip() if col_category else ""

            fp = _fingerprint(
                tx_date, post_date, description, f"{signed_amount:.2f}"
            )
            rows.append(
                ParsedRow(
                    transaction_date=tx_date,
                    posting_date=post_date,
                    description=description,
                    amount=signed_amount,
                    is_debit=is_debit,
                    category=category or None,
                    fingerprint=fp,
                )
            )
        except Exception as exc:  # noqa: BLE001 - we collect and surface to caller
            warnings.append(f"Row {line_no} skipped: {exc}")
    return rows, warnings


def insert_rows(conn, rows: Iterable[ParsedRow]) -> tuple[int, int]:
    """Insert rows, skipping any whose fingerprint already exists.

    Returns (inserted_count, duplicate_count).
    """
    inserted = 0
    duplicates = 0
    for row in rows:
        cur = conn.execute(
            """
            INSERT OR IGNORE INTO transactions
                (posting_date, transaction_date, description, amount,
                 category, is_debit, fingerprint)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                row.posting_date,
                row.transaction_date,
                row.description,
                row.amount,
                row.category,
                row.is_debit,
                row.fingerprint,
            ),
        )
        if cur.rowcount == 1:
            inserted += 1
        else:
            duplicates += 1
    conn.commit()
    return inserted, duplicates
