"""REST-Endpunkte für den Buchkatalog und die Ausleihen-Liste."""

from flask import Blueprint, g, jsonify, request
from sqlalchemy import select, update
from sqlalchemy.dialects.sqlite import insert

from models.ausleihe import Ausleihe
from models.buch import Autor, Buch

from . import fehler

api = Blueprint("api", __name__, url_prefix="/api")

AKTIVE_AUSLEIHE = (
    select(Ausleihe.id)
    .where(Ausleihe.buch_id == Buch.id, Ausleihe.zurueckgegeben_am.is_(None))
    .exists()
)


def _buch_abfrage():
    return select(Buch, (~AKTIVE_AUSLEIHE).label("verfuegbar")).where(Buch.geloescht.is_(False))


def _buch_json(buch, verfuegbar):
    return {
        "id": buch.id,
        "titel": buch.titel,
        "autor": buch.autor.name,
        "autor_id": buch.autor_id,
        "isbn": buch.isbn,
        "erscheinungsjahr": buch.erscheinungsjahr,
        "genre": buch.genre,
        "verfuegbar": verfuegbar,
    }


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


def _buch_daten(daten, *, neu):
    felder = {}
    werte = {}
    for feld, maximum in (("titel", 200), ("autor", 200), ("isbn", 17), ("genre", 50)):
        pflicht = feld in ("titel", "autor")
        if feld not in daten and not (neu and pflicht):
            continue
        wert = daten.get(feld)
        if not isinstance(wert, str) or len(wert.strip()) > maximum or (pflicht and not wert.strip()):
            minimum = 1 if pflicht else 0
            felder[feld] = f"muss ein Text mit {minimum} bis {maximum} Zeichen sein"
        else:
            werte[feld] = wert.strip()

    if "erscheinungsjahr" in daten:
        jahr = daten["erscheinungsjahr"]
        if jahr is None or (type(jahr) is int and 0 <= jahr <= 9999):
            werte["erscheinungsjahr"] = jahr
        else:
            felder["erscheinungsjahr"] = "muss eine Jahreszahl oder null sein"

    return werte, felder


def _autor_zuordnen(werte):
    if "autor" in werte:
        name = werte.pop("autor")
        g.db.execute(insert(Autor).values(name=name).on_conflict_do_nothing(index_elements=[Autor.name]))
        werte["autor_id"] = g.db.scalar(select(Autor.id).where(Autor.name == name))


@api.get("/buecher")
def buecher_liste():
    zeilen = g.db.execute(_buch_abfrage().order_by(Buch.id))
    return jsonify([_buch_json(*zeile) for zeile in zeilen])


@api.get("/buecher/<int:buch_id>")
def buch_detail(buch_id):
    zeile = g.db.execute(_buch_abfrage().where(Buch.id == buch_id)).one_or_none()
    if zeile is None:
        return fehler("Buch nicht gefunden", 404)
    return jsonify(_buch_json(*zeile))


@api.post("/buecher")
def buch_anlegen():
    daten = request.get_json(silent=True)
    if not isinstance(daten, dict):
        return fehler("JSON-Objekt erwartet", 400)
    werte, felder = _buch_daten(daten, neu=True)
    if felder:
        return fehler("Buchdaten sind ungültig", 400, felder)

    _autor_zuordnen(werte)
    buch = Buch(**werte)
    g.db.add(buch)
    g.db.flush()
    antwort = _buch_json(buch, True)
    g.db.commit()
    return jsonify(antwort), 201


@api.put("/buecher/<int:buch_id>")
def buch_aendern(buch_id):
    buch = g.db.execute(_buch_abfrage().where(Buch.id == buch_id)).one_or_none()
    if buch is None:
        return fehler("Buch nicht gefunden", 404)

    daten = request.get_json(silent=True)
    if not isinstance(daten, dict):
        return fehler("JSON-Objekt erwartet", 400)
    werte, felder = _buch_daten(daten, neu=False)
    if felder:
        return fehler("Buchdaten sind ungültig", 400, felder)
    if not werte:
        return jsonify(_buch_json(*buch))

    # Bei parallelem Löschen die Änderung auf aktive Katalogeinträge beschränken.
    _autor_zuordnen(werte)
    ergebnis = g.db.execute(
        update(Buch)
        .where(Buch.id == buch_id, Buch.geloescht.is_(False))
        .values(**werte)
    )
    if ergebnis.rowcount == 0:
        return fehler("Buch nicht gefunden", 404)
    zeile = g.db.execute(
        _buch_abfrage().where(Buch.id == buch_id).execution_options(populate_existing=True)
    ).one()
    antwort = _buch_json(*zeile)
    g.db.commit()
    return jsonify(antwort)


@api.delete("/buecher/<int:buch_id>")
def buch_loeschen(buch_id):
    ergebnis = g.db.execute(
        update(Buch)
        .where(Buch.id == buch_id, Buch.geloescht.is_(False), ~AKTIVE_AUSLEIHE)
        .values(geloescht=True)
    )
    if ergebnis.rowcount == 0:
        vorhanden = g.db.scalar(
            select(Buch.id).where(Buch.id == buch_id, Buch.geloescht.is_(False))
        )
        if vorhanden is None:
            return fehler("Buch nicht gefunden", 404)
        return fehler("Buch hat eine aktive Ausleihe", 409)
    g.db.commit()
    return "", 204


@api.get("/ausleihen")
def ausleihen_liste():
    ausleihen = g.db.scalars(select(Ausleihe).order_by(Ausleihe.id))
    return jsonify([_ausleihe_json(ausleihe) for ausleihe in ausleihen])
