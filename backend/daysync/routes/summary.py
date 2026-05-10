"""Aggregated spending summary for the donut chart and summary cards."""
from __future__ import annotations

from datetime import date

from flask import Blueprint, jsonify, request

from ..db import get_db

bp = Blueprint("summary", __name__, url_prefix="/api")


@bp.get("/summary")
def summary():
    """Return totals + top categories for a given month.

    Query string:
        month=YYYY-MM   (defaults to current month)
        top=<int>       (default 5; rest grouped as "Other")
    """
    month = request.args.get("month") or date.today().strftime("%Y-%m")
    try:
        top_n = max(1, min(int(request.args.get("top", 5)), 12))
    except ValueError:
        top_n = 5

    db = get_db()

    totals = db.execute(
        """
        SELECT
            COALESCE(SUM(CASE WHEN is_debit = 1 THEN -amount ELSE 0 END), 0) AS spent,
            COALESCE(SUM(CASE WHEN is_debit = 0 THEN amount  ELSE 0 END), 0) AS income,
            COUNT(*) AS count
        FROM transactions
        WHERE substr(transaction_date, 1, 7) = ?
        """,
        (month,),
    ).fetchone()

    cat_rows = db.execute(
        """
        SELECT COALESCE(NULLIF(category, ''), 'Uncategorized') AS name,
               SUM(-amount) AS total
        FROM transactions
        WHERE is_debit = 1
          AND substr(transaction_date, 1, 7) = ?
        GROUP BY name
        ORDER BY total DESC
        """,
        (month,),
    ).fetchall()

    categories = [{"name": r["name"], "total": round(r["total"], 2)} for r in cat_rows]
    top = categories[:top_n]
    rest = categories[top_n:]
    if rest:
        top.append(
            {
                "name": "Other",
                "total": round(sum(c["total"] for c in rest), 2),
            }
        )

    return jsonify(
        {
            "month": month,
            "spent": round(totals["spent"], 2),
            "income": round(totals["income"], 2),
            "count": totals["count"],
            "categories": top,
        }
    )
