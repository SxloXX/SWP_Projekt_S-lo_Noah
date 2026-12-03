from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path
from threading import Barrier

from alembic import command
from alembic.config import Config
import pytest
from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app import create_app
from seed import seed


@pytest.fixture
def alembic_config(tmp_path, monkeypatch):
    monkeypatch.setenv("BUECHEREI_DB", str(tmp_path / "test.sqlite3"))
    return Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))


@pytest.fixture
def app(alembic_config):
    command.upgrade(alembic_config, "head")
    app = create_app({"TESTING": True})
    engine = app.extensions["datenbank"]
    with Session(engine) as session, session.begin():
        assert seed(session)
    yield app
    engine.dispose()


@pytest.fixture
def client(app):
    return app.test_client()


def test_migration_und_seed(alembic_config, app):
    engine = app.extensions["datenbank"]
    assert {"autoren", "mitglieder", "buecher", "ausleihen"} <= set(inspect(engine).get_table_names())
    command.check(alembic_config)
    with Session(engine) as session, session.begin():
        assert not seed(session)

    command.downgrade(alembic_config, "base")
    assert set(inspect(engine).get_table_names()) == {"alembic_version"}
    command.upgrade(alembic_config, "head")
    assert app.test_client().get("/api/buecher").json == []


def test_buch_anlegen_aendern_lesen_und_loeschen(client):
    antwort = client.post(
        "/api/buecher",
        json={"titel": "  Das Schloss  ", "autor": "Franz Kafka", "isbn": "0-8044-2957-X"},
    )
    assert antwort.status_code == 201
    buch = antwort.json
    assert buch["titel"] == "Das Schloss"
    assert buch["autor_id"] == client.get("/api/buecher/2").json["autor_id"]
    assert buch["verfuegbar"] is True

    pfad = f"/api/buecher/{buch['id']}"
    antwort = client.put(pfad, json={"autor": "Neue Autorin", "erscheinungsjahr": 0, "verfuegbar": False})
    assert antwort.status_code == 200
    assert antwort.json["autor"] == "Neue Autorin"
    assert antwort.json["titel"] == "Das Schloss"
    assert antwort.json["erscheinungsjahr"] == 0
    assert antwort.json["verfuegbar"] is True

    neue_app = create_app({"TESTING": True})
    try:
        assert neue_app.test_client().get(pfad).json == antwort.json
    finally:
        neue_app.extensions["datenbank"].dispose()
    assert client.delete(pfad).status_code == 204
    assert client.get(pfad).status_code == 404
    assert client.put(pfad, json={"titel": "Zurück"}).status_code == 404
    assert client.delete(pfad).status_code == 404


@pytest.mark.parametrize(
    ("daten", "felder"),
    [
        ({"titel": "  ", "autor": []}, {"titel", "autor"}),
        ({"titel": "Buch", "autor": "Autor", "genre": "G" * 51, "isbn": "978-abc"}, {"genre", "isbn"}),
        ({"titel": "Buch", "autor": "Autor", "erscheinungsjahr": True}, {"erscheinungsjahr"}),
        ({"titel": "Buch", "autor": "Autor", "erscheinungsjahr": date.today().year + 1}, {"erscheinungsjahr"}),
    ],
)
def test_ungueltige_buchfelder(client, daten, felder):
    antwort = client.post("/api/buecher", json=daten)
    assert antwort.status_code == 400
    assert set(antwort.json["felder"]) == felder


def test_ungueltiger_request(client):
    assert client.post("/api/buecher", json=["Liste"]).status_code == 400
    antwort = client.put("/api/buecher/2", json={"autor": "  "})
    assert antwort.status_code == 400
    assert client.get("/api/buecher/2").json["autor"] == "Franz Kafka"
    assert client.get("/api/unbekannt").json["fehler"]
    assert "GET" in client.patch("/api/buecher").headers["Allow"]


def test_suche_filter_sortierung_und_pagination(client):
    buch = client.post("/api/buecher", json={"titel": "Über 100 %", "autor": "Test"}).json
    assert [eintrag["id"] for eintrag in client.get("/api/buecher?suchbegriff=ÜBER").json] == [buch["id"]]
    assert [eintrag["id"] for eintrag in client.get("/api/buecher?suchbegriff=%25").json] == [buch["id"]]
    assert [eintrag["id"] for eintrag in client.get("/api/buecher?suchbegriff=kafka").json] == [2]
    daten = client.get("/api/buecher?genre=Roman&sortierung=erscheinungsjahr&richtung=ab&pro_seite=1").json
    assert daten == {
        "ergebnisse": [client.get("/api/buecher/3").json],
        "gesamt": 2,
        "seite": 1,
        "pro_seite": 1,
    }
    assert client.get("/api/buecher?seite=999999999999999999999").json["ergebnisse"] == []
    ergebnisse = client.get("/api/buecher?sortierung=genre&richtung=ab").json["ergebnisse"]
    assert [eintrag["id"] for eintrag in ergebnisse] == [1, 3, 2, buch["id"]]
    antwort = client.get("/api/buecher?seite=0&pro_seite=101&sortierung=falsch&richtung=falsch")
    assert antwort.status_code == 400
    assert set(antwort.json["felder"]) == {"seite", "pro_seite", "sortierung", "richtung"}


def test_ausleihe_verlaengern_zurueckgeben_und_historie_erhalten(client):
    assert client.get("/api/autoren").json[1]["name"] == "Franz Kafka"
    assert client.get("/api/mitglieder").json[0]["email"] == "anna@example.org"
    antwort = client.post("/api/ausleihen", json={"buch_id": 2, "mitglied_id": 1})
    assert antwort.status_code == 201
    ausleihe = antwort.json
    frist = date.fromisoformat(ausleihe["ausgeliehen_am"]) + timedelta(days=28)
    assert ausleihe["rueckgabe_am"] == frist.isoformat()
    assert client.get("/api/buecher/2").json["verfuegbar"] is False
    assert client.delete("/api/buecher/2").status_code == 409

    pfad = f"/api/ausleihen/{ausleihe['id']}"
    for anzahl in (1, 2):
        antwort = client.put(f"{pfad}/verlaengerung")
        assert antwort.status_code == 200
        assert antwort.json["verlaengerungen"] == anzahl
        assert antwort.json["rueckgabe_am"] == (frist + timedelta(days=14 * anzahl)).isoformat()

    assert client.put(f"{pfad}/verlaengerung").status_code == 409
    antwort = client.put(f"{pfad}/rueckgabe")
    assert antwort.status_code == 200
    assert antwort.json["zurueckgegeben_am"]
    assert client.get("/api/buecher/2").json["verfuegbar"] is True
    assert client.put(f"{pfad}/rueckgabe").status_code == 409
    assert client.put(f"{pfad}/verlaengerung").status_code == 409

    assert client.delete("/api/buecher/2").status_code == 204
    assert client.get("/api/ausleihen?aktiv=true&buch_id=2").json == []
    assert client.get("/api/ausleihen?aktiv=false&buch_id=2").json == [antwort.json]
    assert client.post("/api/ausleihen", json={"buch_id": 2, "mitglied_id": 1}).status_code == 404


def test_ausleihfehler(client):
    assert client.post("/api/ausleihen", json={"buch_id": 2, "mitglied_id": 999}).status_code == 404
    assert client.post("/api/ausleihen", json={"buch_id": 1, "mitglied_id": 1}).status_code == 409
    assert client.post("/api/ausleihen", json={"buch_id": True}).status_code == 400
    assert client.get("/api/ausleihen?aktiv=ja&buch_id=-1").status_code == 400
    assert client.put("/api/ausleihen/999/rueckgabe").status_code == 404
    assert client.put("/api/ausleihen/999/verlaengerung").status_code == 404


def test_parallele_ausleihe_vom_selben_buch(app):
    start = Barrier(2)

    def ausleihen(mitglied_id):
        client = app.test_client()
        start.wait(timeout=5)
        return client.post("/api/ausleihen", json={"buch_id": 2, "mitglied_id": mitglied_id}).status_code

    with ThreadPoolExecutor(max_workers=2) as pool:
        status = list(pool.map(ausleihen, (1, 2)))
    assert sorted(status) == [201, 409]
    assert len(app.test_client().get("/api/ausleihen?aktiv=true&buch_id=2").json) == 1
