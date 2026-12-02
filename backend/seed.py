"""Lade lokale Beispieldaten in eine leere, migrierte Bücherei-Datenbank."""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from api.data import AUSLEIHEN, BUECHER
from datenbank import datenbank_engine
from models.ausleihe import Ausleihe, Mitglied
from models.buch import Autor, Buch


def seed(session):
    for modell in (Buch, Autor, Mitglied, Ausleihe):
        if session.scalar(select(modell.id).limit(1)) is not None:
            return False

    autoren = {}
    buecher = {}
    for daten in BUECHER:
        buch = Buch(**{feld: wert for feld, wert in daten.items() if feld not in {"autor", "verfuegbar"}})
        name = daten["autor"]
        if name not in autoren:
            autoren[name] = Autor(name=name)
        buch.autor = autoren[name]
        buecher[buch.id] = buch

    mitglieder = {
        "Anna Schmidt": Mitglied(name="Anna Schmidt", email="anna@example.org"),
        "Jonas Weber": Mitglied(name="Jonas Weber", email="jonas@example.org"),
    }
    session.add_all(buecher.values())
    session.add_all(mitglieder.values())
    session.flush()
    for daten in AUSLEIHEN:
        session.add(
            Ausleihe(
                id=daten["id"],
                buch_id=daten["buch_id"],
                mitglied=mitglieder[daten["mitglied"]],
                ausgeliehen_am=date.fromisoformat(daten["ausgeliehen_am"]),
                rueckgabe_am=date.fromisoformat(daten["rueckgabe_am"]),
            )
        )
    return True


if __name__ == "__main__":
    with Session(datenbank_engine()) as session, session.begin():
        geladen = seed(session)
    print("Beispieldaten geladen." if geladen else "Die Datenbank enthält bereits Daten.")
