"""Smoke tests for the CSV importer. Run from backend/ with:

    python -m unittest discover -s tests
"""
import sqlite3
import unittest

from daysync.csv_import import insert_rows, parse_csv


SAMPLE = b"""Transaction Date,Posting Date,Description,Memo,Amount,Credit Debit Indicator,Balance,Check Number,Fees,Category
05/01/2026,05/02/2026,WHOLE FOODS,Groceries,82.31,Debit,1234.56,,,Groceries
05/03/2026,05/03/2026,PAYROLL,Direct Deposit,2200.00,Credit,3389.56,,,Income
"""


class CsvImportTests(unittest.TestCase):
    def setUp(self):
        self.conn = sqlite3.connect(":memory:")
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(
            """
            CREATE TABLE transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                posting_date TEXT NOT NULL,
                transaction_date TEXT NOT NULL,
                description TEXT NOT NULL,
                amount REAL NOT NULL,
                category TEXT,
                is_debit INTEGER NOT NULL,
                fingerprint TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            """
        )

    def test_parse_normalizes_dates_and_signs(self):
        rows, warnings = parse_csv(SAMPLE)
        self.assertEqual(warnings, [])
        self.assertEqual(len(rows), 2)

        debit = next(r for r in rows if r.description == "WHOLE FOODS")
        credit = next(r for r in rows if r.description == "PAYROLL")

        self.assertEqual(debit.transaction_date, "2026-05-01")
        self.assertEqual(debit.posting_date, "2026-05-02")
        self.assertEqual(debit.is_debit, 1)
        self.assertAlmostEqual(debit.amount, -82.31)

        self.assertEqual(credit.is_debit, 0)
        self.assertAlmostEqual(credit.amount, 2200.00)

    def test_dedupe_on_reimport(self):
        rows, _ = parse_csv(SAMPLE)
        inserted, dupes = insert_rows(self.conn, rows)
        self.assertEqual((inserted, dupes), (2, 0))

        inserted, dupes = insert_rows(self.conn, rows)
        self.assertEqual((inserted, dupes), (0, 2))

        total = self.conn.execute("SELECT COUNT(*) AS n FROM transactions").fetchone()
        self.assertEqual(total["n"], 2)


if __name__ == "__main__":
    unittest.main()
