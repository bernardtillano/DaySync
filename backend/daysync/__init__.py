"""DaySync Flask app factory.

The factory pattern lets tests and production share one definition of the app
without running module-level side effects on import.
"""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

from .db import init_db


def create_app(test_config: dict | None = None) -> Flask:
    backend_root = Path(__file__).resolve().parent.parent
    load_dotenv(backend_root / ".env")

    app = Flask(__name__, instance_relative_config=True)
    Path(app.instance_path).mkdir(parents=True, exist_ok=True)

    app.config.from_mapping(
        SECRET_KEY=os.environ.get("FLASK_SECRET_KEY", "dev-secret-change-me"),
        DATABASE=str(Path(app.instance_path) / "daysync.sqlite"),
        TOKEN_PATH=str(backend_root / "calendar_token.json"),
        FRONTEND_ORIGIN=os.environ.get("FRONTEND_ORIGIN", "http://localhost:3000"),
        GOOGLE_CLIENT_ID=os.environ.get("GOOGLE_CLIENT_ID", ""),
        GOOGLE_CLIENT_SECRET=os.environ.get("GOOGLE_CLIENT_SECRET", ""),
        GOOGLE_REDIRECT_URI=os.environ.get(
            "GOOGLE_REDIRECT_URI", "http://localhost:5000/api/calendar/callback"
        ),
        DASHBOARD_PASSCODE=os.environ.get("DASHBOARD_PASSCODE", "1234"),
    )

    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["FRONTEND_ORIGIN"]}},
        supports_credentials=True,
    )

    init_db(app)

    from .routes.health import bp as health_bp
    from .routes.transactions import bp as transactions_bp
    from .routes.summary import bp as summary_bp
    from .routes.calendar_routes import bp as calendar_bp

    app.register_blueprint(health_bp)
    app.register_blueprint(transactions_bp)
    app.register_blueprint(summary_bp)
    app.register_blueprint(calendar_bp)

    return app
