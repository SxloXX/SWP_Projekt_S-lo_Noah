"""Gemeinsames Fehlerformat der REST-API."""

from flask import jsonify


def fehler(meldung, status, felder=None):
    antwort = {"fehler": meldung}
    if felder:
        antwort["felder"] = felder
    return jsonify(antwort), status
