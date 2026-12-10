# SWP_Projekt_S-lo_Noah

Bücherei-Portal: eine Web-App, mit der eine Bücherei ihren Bestand und ihre Ausleihen verwaltet. Das Backend ist mit **Flask** gebaut, die Oberfläche mit **Vue 3**.

**Funktionen**

- Bücher anlegen, ändern und löschen, mit Prüfung der Eingaben
- Bücherliste mit Suche, Genre-Filter, Sortierung und Seiten
- Bücher an Mitglieder ausleihen, verlängern und zurückgeben
- Übersicht aller Ausleihen mit Status (aktiv, überfällig, zurückgegeben)
- Bedienbar am Handy, per Tastatur und mit Screenreader

## Stack

| Ebene | Technik |
| --- | --- |
| Frontend | Vue 3, Vue Router, Vite |
| Backend | Flask, Flask-CORS |
| Datenbank | SQLite mit SQLAlchemy, Migrationen mit Alembic |
| Tests | pytest (Backend), Vitest (Frontend) |

## Lokal starten

Voraussetzungen: [Python 3](https://www.python.org) (getestet mit 3.14) und [Node.js](https://nodejs.org) (getestet mit 24). Backend und Frontend laufen gleichzeitig, also in **zwei Terminals**.

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe app.py
```

`alembic upgrade head` legt die Datenbank an, `seed.py` füllt sie mit Beispieldaten. Beim nächsten Mal reicht die letzte Zeile im Ordner `backend`. Die API läuft dann auf `http://localhost:5000`.

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Die App läuft auf **http://localhost:5173**. Vite leitet alle Anfragen an `/api` an das Backend weiter.

### Wenn etwas nicht klappt

| Problem | Lösung |
| --- | --- |
| `python` wird unter Windows nicht gefunden | `py -m venv .venv` verwenden, der Rest bleibt gleich |
| macOS oder Linux | `python3 -m venv .venv`, danach `.venv/bin/python` statt `.\.venv\Scripts\python.exe` |
| „Läuft das Backend?“ in der App | Das Backend im zweiten Terminal starten |
| `no such table` im Backend | `alembic upgrade head` und danach `seed.py` ausführen |
| Mit den Beispieldaten neu anfangen | Backend beenden, `backend/instance/buecherei.sqlite3` löschen, dann `alembic upgrade head` und `seed.py`. Alle eigenen Daten gehen dabei verloren. |

## Tests

Im Ordner `backend`:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest
```

Im Ordner `frontend` (Node ab 22.22.2 oder ab 24.15):

```powershell
npm test
npm run build
```

## Projektstruktur

```text
backend/
  app.py              Flask-App, Einstiegspunkt
  api/                REST-Endpunkte und Prüfung der Eingaben
  models/             Datenmodelle (Buch, Autor, Mitglied, Ausleihe)
  migrations/         Alembic-Migrationen
  datenbank.py        Verbindung zu SQLite
  seed.py             Beispieldaten laden
  tests/              pytest
frontend/
  src/views/          Seiten: Liste, Detail, Formular, Ausleihen
  src/components/     Wiederverwendbare Bausteine
  src/api/            Zugriff auf die API
  src/utils/          Fristen, Status und Formularprüfung
  src/router/         Routen
  tests/              Vitest
docs/                 API-Vertrag, Datenmodell, Arbeitsteilung, Handoff
```

## API

| Methode | Pfad | Funktion |
| --- | --- | --- |
| `GET` | `/api/buecher` | Bücher suchen, filtern, sortieren und seitenweise abrufen |
| `GET` | `/api/buecher/<id>` | Ein Buch |
| `POST` | `/api/buecher` | Buch anlegen |
| `PUT` | `/api/buecher/<id>` | Buch ändern |
| `DELETE` | `/api/buecher/<id>` | Buch löschen |
| `GET` | `/api/ausleihen` | Ausleihen, filterbar nach Buch und Status |
| `POST` | `/api/ausleihen` | Buch ausleihen |
| `PUT` | `/api/ausleihen/<id>/rueckgabe` | Buch zurückgeben |
| `PUT` | `/api/ausleihen/<id>/verlaengerung` | Ausleihe verlängern |
| `GET` | `/api/autoren` | Alle Autor:innen |
| `GET` | `/api/mitglieder` | Alle Mitglieder |

Parameter, Datenformate und Fehlercodes stehen im [API-Vertrag](docs/API_VERTRAG.md).

## Dokumentation

- [backend/README.md](backend/README.md): API im Detail, Prüfregeln, Datenbank
- [frontend/README.md](frontend/README.md): Ansichten, Design, Barrierefreiheit, Tests
- [docs/API_VERTRAG.md](docs/API_VERTRAG.md): Vereinbarung zwischen Frontend und Backend
- [docs/DATENMODELL.md](docs/DATENMODELL.md): Tabellen und Beziehungen
- [docs/ARBEITSTEILUNG.md](docs/ARBEITSTEILUNG.md): Aufgaben und Fortschritt (Noah: Frontend, Sülo: Backend)
- [docs/HANDOFF.md](docs/HANDOFF.md): ausführlicher Stand mit Branches und Entscheidungen

## Mitarbeit

`main` enthält Releases, `develop` den gemeinsamen Stand. Neue Arbeit beginnt auf einem eigenen Branch (`feature/…`, `fix/…`, `docs/…`) und kommt per Pull Request mit Review nach `develop`. Regeln und Checkliste stehen in [CONTRIBUTING.md](CONTRIBUTING.md).

## Offen

- [ ] Anmeldung für Mitarbeiter:innen (optional). Bis dahin ist die API ungeschützt und nur für den lokalen Betrieb gedacht.
