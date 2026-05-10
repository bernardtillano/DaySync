"""Transaction-related endpoints: list, upload CSV, update category."""
from __future__ import annotations

from flask import Blueprint, jsonify, request

from ..csv_import import insert_rows, parse_csv
from ..db import get_db

bp = Blueprint("transactions", __name__, url_prefix="/api")


def _row_to_dict(row):
    return {
        "id": row["id"],
        "posting_date": row["posting_date"],
        "transaction_date": row["transaction_date"],
        "description": row["description"],
        "amount": row["amount"],
        "category": row["category"],
        "is_debit": bool(row["is_debit"]),
    }


@bp.get("/transactions")
def list_transactions():
    """Filters supported via query string:
        - month=YYYY-MM
        - start=YYYY-MM-DD, end=YYYY-MM-DD
        - category=<name>
        - limit=<int>  (default 500)
    """
    db = get_db()
    month = request.args.get("month")
    start = request.args.get("start")
    end = request.args.get("end")
    category = request.args.get("category")
    try:
        limit = min(int(request.args.get("limit", 500)), 5000)
    except ValueError:
        limit = 500

    where = []
    params: list = []
    if month:
        where.append("substr(transaction_date, 1, 7) = ?")
        params.append(month)
    if start:
        where.append("transaction_date >= ?")
        params.append(start)
    if end:
        where.append("transaction_date <= ?")
        params.append(end)
    if category:
        where.append("COALESCE(category, '') = ?")
        params.append(category)

    sql = "SELECT * FROM transactions"
    if where:
        sql += " WHERE " + " AND ".join(where)
    sql += " ORDER BY transaction_date DESC, id DESC LIMIT ?"
    params.append(limit)

    rows = db.execute(sql, params).fetchall()
    return jsonify({"transactions": [_row_to_dict(r) for r in rows]})


@bp.patch("/transactions/<int:tx_id>")
def update_transaction(tx_id: int):
    payload = request.get_json(silent=True) or {}
    category = payload.get("category")
    if category is not None and not isinstance(category, str):
        return jsonify({"error": "category must be a string or null"}), 400

    db = get_db()
    cur = db.execute(
        "UPDATE transactions SET category = ? WHERE id = ?",
        (category, tx_id),
    )
    db.commit()
    if cur.rowcount == 0:
        return jsonify({"error": "transaction not found"}), 404

    row = db.execute("SELECT * FROM transactions WHERE id = ?", (tx_id,)).fetchone()
    return jsonify({"transaction": _row_to_dict(row)})


@bp.post("/transactions/upload")
def upload_csv():
    file = request.files.get("file")
    if file is None or file.filename == "":
        return jsonify({"error": "Attach a CSV file under the 'file' field."}), 400
    if not file.filename.lower().endswith(".csv"):
        return jsonify({"error": "File must be a .csv export."}), 400

    rows, warnings = parse_csv(file.read())
    if not rows:
        return (
            jsonify(
                {
                    "error": "Nothing imported.",
                    "warnings": warnings or ["No data rows found."],
                }
            ),
            400,
        )

    db = get_db()
    inserted, duplicates = insert_rows(db, rows)
    return jsonify(
        {
            "inserted": inserted,
            "duplicates": duplicates,
            "total_rows": len(rows),
            "warnings": warnings,
        }
    )


@bp.get("/categories")
def list_categories():
    db = get_db()
    rows = db.execute("SELECT name FROM categories ORDER BY name").fetchall()
    return jsonify({"categories": [r["name"] for r in rows]})
