"""Entry point for running the DaySync Flask backend in development.

Usage (from the backend/ folder, with the venv active):

    python run.py
"""
from daysync import create_app

app = create_app()

if __name__ == "__main__":
    import os
    port = int(os.environ.get("FLASK_RUN_PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "1") == "1"
    app.run(host="0.0.0.0", port=port, debug=debug)
