"""Suche, Filter, Sortierung und Seiten für den Buchkatalog."""

from flask import g, jsonify, request
from sqlalchemy import func, select

from models.buch import Autor, Buch

from . import fehler

SORTIERFELDER = {
    "id": Buch.id,
    "titel": func.casefold(Buch.titel),
    "autor": func.casefold(Autor.name),
    "genre": func.casefold(func.nullif(Buch.genre, "")),
    "erscheinungsjahr": Buch.erscheinungsjahr,
}
SEITENPARAMETER = {"seite", "pro_seite", "sortierung", "richtung"}


def katalog_antwort(abfrage, buch_json):
    parameter = request.args
    abfrage = abfrage.join(Buch.autor)

    suchbegriff = parameter.get("suchbegriff", "").strip()
    if suchbegriff:
        suchbegriff = suchbegriff.casefold()
        abfrage = abfrage.where(
            func.casefold(Buch.titel).contains(suchbegriff, autoescape=True)
            | func.casefold(Autor.name).contains(suchbegriff, autoescape=True)
        )
    genre = parameter.get("genre")
    if genre:
        abfrage = abfrage.where(Buch.genre == genre)

    # Der bisherige Frontend-Client liest eine Liste. Seiten- oder Sortierparameter
    # fordern die Antwort mit Metadaten an.
    if not SEITENPARAMETER.intersection(parameter):
        return jsonify([buch_json(*zeile) for zeile in g.db.execute(abfrage.order_by(Buch.id))])

    seite = _ganzzahl("seite", 1)
    pro_seite = _ganzzahl("pro_seite", 10)
    sortierung = parameter.get("sortierung", "id")
    richtung = parameter.get("richtung", "auf")
    felder = {}
    if seite is None or seite < 1:
        felder["seite"] = "muss eine Ganzzahl ab 1 sein"
    if pro_seite is None or not 1 <= pro_seite <= 100:
        felder["pro_seite"] = "muss eine Ganzzahl von 1 bis 100 sein"
    if sortierung not in SORTIERFELDER:
        felder["sortierung"] = "muss id, titel, autor, genre oder erscheinungsjahr sein"
    if richtung not in ("auf", "ab"):
        felder["richtung"] = "muss auf oder ab sein"
    if felder:
        return fehler("Ungültige Parameter für den Buchkatalog", 400, felder)

    sortierfeld = SORTIERFELDER[sortierung]
    reihenfolge = sortierfeld.desc() if richtung == "ab" else sortierfeld.asc()
    offset = (seite - 1) * pro_seite

    # Anzahl und Seite sollen denselben Stand der Datenbank sehen.
    g.db.connection().exec_driver_sql("BEGIN")
    gesamt = g.db.scalar(select(func.count()).select_from(abfrage.subquery()))
    ergebnisse = []
    if offset < gesamt:
        seitenabfrage = (
            abfrage.order_by(reihenfolge.nulls_last(), Buch.id).offset(offset).limit(pro_seite)
        )
        ergebnisse = [buch_json(*zeile) for zeile in g.db.execute(seitenabfrage)]
    return jsonify(ergebnisse=ergebnisse, gesamt=gesamt, seite=seite, pro_seite=pro_seite)


def _ganzzahl(name, standard):
    if name not in request.args:
        return standard
    return request.args.get(name, type=int)
