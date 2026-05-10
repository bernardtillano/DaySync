"""Liveness check."""
from datetime import datetime, timezone

from flask import Blueprint, jsonify

bp = Blueprint("health", __name__, url_prefix="/api")


@bp.get("/health")
def health():
    return jsonify(
        {
            "status": "ok",
            "service": "daysync-backend",
            "time": datetime.now(timezone.utc).isoformat(),
        }
    )
