"""Google Calendar OAuth + event-fetching endpoints."""
from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, timezone

from flask import Blueprint, current_app, jsonify, redirect, request

from ..google_calendar import (
    SCOPES,
    build_flow,
    fetch_events,
    load_credentials,
    save_credentials,
)

bp = Blueprint("calendar", __name__, url_prefix="/api/calendar")


def _missing_oauth_config() -> str | None:
    if not current_app.config.get("GOOGLE_CLIENT_ID"):
        return "GOOGLE_CLIENT_ID is not set in backend/.env"
    if not current_app.config.get("GOOGLE_CLIENT_SECRET"):
        return "GOOGLE_CLIENT_SECRET is not set in backend/.env"
    return None


@bp.get("/auth")
def auth_start():
    err = _missing_oauth_config()
    if err:
        return jsonify({"error": err}), 400

    flow = build_flow(
        current_app.config["GOOGLE_CLIENT_ID"],
        current_app.config["GOOGLE_CLIENT_SECRET"],
        current_app.config["GOOGLE_REDIRECT_URI"],
    )
    auth_url, _state = flow.authorization_url(
        access_type="offline",
        include_granted_scopes="true",
        prompt="consent",
    )
    return jsonify({"redirect_url": auth_url})


@bp.get("/callback")
def auth_callback():
    err = _missing_oauth_config()
    if err:
        return jsonify({"error": err}), 400

    flow = build_flow(
        current_app.config["GOOGLE_CLIENT_ID"],
        current_app.config["GOOGLE_CLIENT_SECRET"],
        current_app.config["GOOGLE_REDIRECT_URI"],
    )
    flow.fetch_token(authorization_response=request.url)
    save_credentials(flow.credentials, current_app.config["TOKEN_PATH"])

    # Bounce the browser back to the dashboard so the user lands on something useful.
    return redirect(current_app.config["FRONTEND_ORIGIN"] + "/?calendar=connected")


@bp.get("/status")
def auth_status():
    creds = load_credentials(current_app.config["TOKEN_PATH"])
    return jsonify(
        {
            "connected": bool(creds and creds.valid),
            "scopes": SCOPES,
        }
    )


def _color_for(event: dict) -> str:
    """Stable color per calendar/event based on a hash, so unconfigured events
    still get a consistent left-border tint."""
    palette = [
        "#1a73e8",  # blue
        "#0b8043",  # green
        "#d50000",  # red
        "#f4511e",  # orange
        "#8e24aa",  # purple
        "#039be5",  # cyan
        "#e67c73",  # coral
        "#33b679",  # teal
        "#f6bf26",  # yellow
        "#616161",  # gray
    ]
    key = event.get("organizer", {}).get("email") or event.get("id") or "x"
    idx = int(hashlib.md5(key.encode("utf-8")).hexdigest(), 16) % len(palette)
    return palette[idx]


def _shape_event(event: dict) -> dict:
    start = event.get("start", {})
    end = event.get("end", {})
    all_day = "date" in start
    return {
        "id": event.get("id"),
        "title": event.get("summary", "(no title)"),
        "location": event.get("location"),
        "start": start.get("dateTime") or start.get("date"),
        "end": end.get("dateTime") or end.get("date"),
        "all_day": all_day,
        "color": _color_for(event),
        "html_link": event.get("htmlLink"),
    }


@bp.get("/events")
def events():
    """Return events between ``start`` and ``end`` (ISO date or datetime).

    Defaults to: now → +7 days.
    """
    creds = load_credentials(current_app.config["TOKEN_PATH"])
    if not creds or not creds.valid:
        return (
            jsonify(
                {
                    "connected": False,
                    "error": "Calendar not connected. Hit /api/calendar/auth to start OAuth.",
                    "events": [],
                }
            ),
            200,
        )

    now = datetime.now(timezone.utc)
    default_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    default_end = default_start + timedelta(days=7)

    def _parse(arg: str | None, fallback: datetime) -> datetime:
        if not arg:
            return fallback
        try:
            if "T" in arg:
                return datetime.fromisoformat(arg.replace("Z", "+00:00"))
            return datetime.fromisoformat(arg).replace(tzinfo=timezone.utc)
        except ValueError:
            return fallback

    start_dt = _parse(request.args.get("start"), default_start)
    end_dt = _parse(request.args.get("end"), default_end)

    items = fetch_events(
        creds,
        start_dt.isoformat(),
        end_dt.isoformat(),
        max_results=int(request.args.get("max", 250)),
    )
    return jsonify(
        {
            "connected": True,
            "range": {"start": start_dt.isoformat(), "end": end_dt.isoformat()},
            "events": [_shape_event(e) for e in items],
        }
    )
