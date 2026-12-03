"""Validierung für neue und geänderte Buchdaten."""

from datetime import date
import re


def buch_daten(daten, *, neu):
    felder = {}
    werte = {}
    for feld, maximum in (("titel", 200), ("autor", 200), ("isbn", 17), ("genre", 50)):
        pflicht = feld in ("titel", "autor")
        if feld not in daten and not (neu and pflicht):
            continue
        wert = daten.get(feld)
        if not isinstance(wert, str):
            felder[feld] = "muss ein Text sein"
            continue

        wert = wert.strip()
        minimum = int(pflicht)
        if not minimum <= len(wert) <= maximum:
            felder[feld] = f"muss {minimum} bis {maximum} Zeichen lang sein"
        else:
            werte[feld] = wert

    isbn = werte.get("isbn")
    if isbn and not _isbn_format_gueltig(isbn):
        felder["isbn"] = "muss das Format einer ISBN-10 oder ISBN-13 haben"

    if "erscheinungsjahr" in daten:
        jahr = daten["erscheinungsjahr"]
        aktuelles_jahr = date.today().year
        if jahr is None or (type(jahr) is int and 0 <= jahr <= aktuelles_jahr):
            werte["erscheinungsjahr"] = jahr
        else:
            felder["erscheinungsjahr"] = f"muss zwischen 0 und {aktuelles_jahr} liegen oder null sein"

    return werte, felder


def _isbn_format_gueltig(isbn):
    if re.fullmatch(r"[0-9]+(?:-[0-9]+)*(?:-?[Xx])?", isbn) is None:
        return False
    return re.fullmatch(r"[0-9]{9}[0-9Xx]|[0-9]{13}", isbn.replace("-", "")) is not None
