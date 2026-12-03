"""Gemeinsame SQLite-Verbindung für API, Migrationen und Beispieldaten."""

import os
from pathlib import Path

from sqlalchemy import URL, create_engine, event

STANDARD_DB = Path(__file__).resolve().parent / "instance" / "buecherei.sqlite3"


def datenbank_engine(pfad=None):
    datei = Path(pfad or os.environ.get("BUECHEREI_DB", STANDARD_DB)).resolve()
    datei.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(datei)))

    @event.listens_for(engine, "connect")
    def sqlite_verbindung_einrichten(verbindung, _):
        verbindung.execute("PRAGMA foreign_keys = ON").close()
        verbindung.create_function("casefold", 1, _casefold, deterministic=True)

    return engine


def _casefold(wert):
    return wert.casefold() if wert is not None else None
