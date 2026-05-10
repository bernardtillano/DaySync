"""Thin wrapper around the Google Calendar API.

OAuth design choice: we use the installed-app / web flow with one stored
``calendar_token.json`` file on disk. The dashboard is single-user, so we
don't need session-per-user storage. The token is refreshed automatically
once it expires.
"""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build

SCOPES = ["https://www.googleapis.com/auth/calendar.readonly"]


def _client_config(client_id: str, client_secret: str, redirect_uri: str) -> dict:
    return {
        "web": {
            "client_id": client_id,
            "client_secret": client_secret,
            "auth_uri": "https://accounts.google.com/o/oauth2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [redirect_uri],
        }
    }


def build_flow(
    client_id: str,
    client_secret: str,
    redirect_uri: str,
    state: str | None = None,
) -> Flow:
    return Flow.from_client_config(
        _client_config(client_id, client_secret, redirect_uri),
        scopes=SCOPES,
        redirect_uri=redirect_uri,
        state=state,
    )


def save_credentials(creds: Credentials, token_path: str) -> None:
    Path(token_path).parent.mkdir(parents=True, exist_ok=True)
    with open(token_path, "w", encoding="utf-8") as fh:
        fh.write(creds.to_json())


def load_credentials(token_path: str) -> Credentials | None:
    if not os.path.exists(token_path):
        return None
    with open(token_path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    creds = Credentials.from_authorized_user_info(data, SCOPES)
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
        save_credentials(creds, token_path)
    return creds


def fetch_events(
    creds: Credentials,
    time_min_iso: str,
    time_max_iso: str,
    max_results: int = 50,
) -> list[dict[str, Any]]:
    service = build("calendar", "v3", credentials=creds, cache_discovery=False)
    resp = (
        service.events()
        .list(
            calendarId="primary",
            timeMin=time_min_iso,
            timeMax=time_max_iso,
            maxResults=max_results,
            singleEvents=True,
            orderBy="startTime",
        )
        .execute()
    )
    return resp.get("items", [])
