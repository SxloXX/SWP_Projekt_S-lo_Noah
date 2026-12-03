"""Einstiegspunkt für den Flask-Webserver des Bücherei-Portals."""

from flask import Flask, g
from flask_cors import CORS
from sqlalchemy.orm import Session

from api.ausleihen import ausleihen_api
from api.routes import api
from datenbank import datenbank_engine


def create_app(config=None) -> Flask:
    """Erzeugt die Flask-App und registriert die API."""
    app = Flask(__name__)
    app.config.from_mapping(BUECHEREI_DB=None)
    if config is not None:
        app.config.update(config)

    engine = datenbank_engine(app.config["BUECHEREI_DB"])
    app.extensions["datenbank"] = engine

    @app.before_request
    def datenbank_session_starten():
        g.db = Session(engine)

    @app.teardown_appcontext
    def datenbank_session_schliessen(_fehler):
        session = g.pop("db", None)
        if session is not None:
            session.close()

    CORS(app)  # erlaubt dem Vue-Dev-Server (localhost:5173) den Zugriff
    app.register_blueprint(api)
    app.register_blueprint(ausleihen_api)
    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
