"""Gemeinsames Fehlerformat der REST-API."""

from flask import jsonify

MAX_ID = 2**63 - 1


def fehler(meldung, status, felder=None):
    antwort = {"fehler": meldung}
    if felder:
        antwort["felder"] = felder
    return jsonify(antwort), status
