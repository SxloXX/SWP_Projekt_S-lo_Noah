"""Ausleihen und Stammdaten des Bücherei-Portals."""

from datetime import date, timedelta

from flask import Blueprint, g, jsonify, request
from sqlalchemy import func, literal, select, true, update
from sqlalchemy.dialects.sqlite import insert

from models.ausleihe import Ausleihe, Mitglied
from models.buch import Autor, Buch

from . import fehler

ausleihen_api = Blueprint("ausleihen", __name__, url_prefix="/api")

AUSLEIHFRIST = timedelta(days=28)
VERLAENGERUNG_TAGE = 14
MAX_VERLAENGERUNGEN = 2
MAX_ID = 2**63 - 1
AKTIV = Ausleihe.zurueckgegeben_am.is_(None)


def _ausleihe_json(ausleihe):
    return {
        "id": ausleihe.id,
        "buch_id": ausleihe.buch_id,
        "mitglied": ausleihe.mitglied.name,
        "mitglied_id": ausleihe.mitglied_id,
        "ausgeliehen_am": ausleihe.ausgeliehen_am.isoformat(),
        "rueckgabe_am": ausleihe.rueckgabe_am.isoformat(),
        "zurueckgegeben_am": (
            ausleihe.zurueckgegeben_am.isoformat() if ausleihe.zurueckgegeben_am else None
        ),
        "verlaengerungen": ausleihe.verlaengerungen,
    }


def _ausleihe_antwort(ausleihe_id, status):
    ausleihe = g.db.get(Ausleihe, ausleihe_id)
    antwort = _ausleihe_json(ausleihe)
    g.db.commit()
    return jsonify(antwort), status


@ausleihen_api.get("/ausleihen")
def ausleihen_liste():
    abfrage = select(Ausleihe).order_by(Ausleihe.id)
    felder = {}

    buch_id = request.args.get("buch_id")
    if buch_id is not None:
        nummer = request.args.get("buch_id", type=int)
        if nummer is None or not 1 <= nummer <= MAX_ID:
            felder["buch_id"] = "muss eine gültige positive ID sein"
        else:
            abfrage = abfrage.where(Ausleihe.buch_id == nummer)

    aktiv = request.args.get("aktiv")
    if aktiv == "true":
        abfrage = abfrage.where(AKTIV)
    elif aktiv == "false":
        abfrage = abfrage.where(~AKTIV)
    elif aktiv is not None:
        felder["aktiv"] = "muss true oder false sein"

    if felder:
        return fehler("Ungültige Filter für Ausleihen", 400, felder)
    return jsonify([_ausleihe_json(ausleihe) for ausleihe in g.db.scalars(abfrage)])


@ausleihen_api.post("/ausleihen")
def ausleihe_anlegen():
    daten = request.get_json(silent=True)
    if not isinstance(daten, dict):
        return fehler("JSON-Objekt erwartet", 400)

    felder = {}
    for feld in ("buch_id", "mitglied_id"):
        wert = daten.get(feld)
        if type(wert) is not int or not 1 <= wert <= MAX_ID:
            felder[feld] = "muss eine gültige positive ID sein"
    if felder:
        return fehler("Ausleihdaten sind ungültig", 400, felder)

    heute = date.today()
    buch_id = daten["buch_id"]
    mitglied_id = daten["mitglied_id"]
    buch_im_katalog = (Buch.id == buch_id, Buch.geloescht.is_(False))

    # Katalogstatus und Mitglied in demselben Statement prüfen, das die Ausleihe anlegt.
    ausleihe_daten = (
        select(Buch.id, Mitglied.id, literal(heute), literal(heute + AUSLEIHFRIST))
        .select_from(Buch)
        .join(Mitglied, true())
        .where(*buch_im_katalog, Mitglied.id == mitglied_id)
    )
    ausleihe_id = g.db.scalar(
        insert(Ausleihe)
        .from_select(
            ["buch_id", "mitglied_id", "ausgeliehen_am", "rueckgabe_am"], ausleihe_daten
        )
        .on_conflict_do_nothing(index_elements=[Ausleihe.buch_id], index_where=AKTIV)
        .returning(Ausleihe.id)
    )
    if ausleihe_id is not None:
        return _ausleihe_antwort(ausleihe_id, 201)
    if g.db.scalar(select(Buch.id).where(*buch_im_katalog)) is None:
        return fehler("Buch nicht gefunden", 404)
    if g.db.get(Mitglied, mitglied_id) is None:
        return fehler("Mitglied nicht gefunden", 404)
    return fehler("Buch ist bereits ausgeliehen", 409)


@ausleihen_api.put("/ausleihen/<int(max=9223372036854775807):ausleihe_id>/rueckgabe")
def ausleihe_zurueckgeben(ausleihe_id):
    geaendert = g.db.scalar(
        update(Ausleihe)
        .where(Ausleihe.id == ausleihe_id, AKTIV)
        .values(zurueckgegeben_am=date.today())
        .returning(Ausleihe.id)
    )
    if geaendert is not None:
        return _ausleihe_antwort(geaendert, 200)
    if g.db.get(Ausleihe, ausleihe_id) is None:
        return fehler("Ausleihe nicht gefunden", 404)
    return fehler("Buch wurde bereits zurückgegeben", 409)


@ausleihen_api.put("/ausleihen/<int(max=9223372036854775807):ausleihe_id>/verlaengerung")
def ausleihe_verlaengern(ausleihe_id):
    geaendert = g.db.scalar(
        update(Ausleihe)
        .where(Ausleihe.id == ausleihe_id, AKTIV, Ausleihe.verlaengerungen < MAX_VERLAENGERUNGEN)
        .values(
            verlaengerungen=Ausleihe.verlaengerungen + 1,
            rueckgabe_am=func.date(Ausleihe.rueckgabe_am, f"+{VERLAENGERUNG_TAGE} days"),
        )
        .returning(Ausleihe.id)
    )
    if geaendert is not None:
        return _ausleihe_antwort(geaendert, 200)
    ausleihe = g.db.get(Ausleihe, ausleihe_id)
    if ausleihe is None:
        return fehler("Ausleihe nicht gefunden", 404)
    if ausleihe.zurueckgegeben_am is not None:
        return fehler("Buch wurde bereits zurückgegeben", 409)
    return fehler("Maximale Anzahl an Verlängerungen erreicht", 409)


@ausleihen_api.get("/autoren")
def autoren_liste():
    autoren = g.db.scalars(select(Autor).order_by(Autor.id))
    return jsonify([{"id": autor.id, "name": autor.name} for autor in autoren])


@ausleihen_api.get("/mitglieder")
def mitglieder_liste():
    mitglieder = g.db.scalars(select(Mitglied).order_by(Mitglied.id))
    return jsonify(
        [{"id": mitglied.id, "name": mitglied.name, "email": mitglied.email} for mitglied in mitglieder]
    )
