# Backend (Flask)

Die API des Bücherei-Portals verwendet SQLite. Die Daten bleiben zwischen Neustarts erhalten.

## Start

Im Ordner `backend` ausführen:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m alembic upgrade head
.venv\Scripts\python.exe seed.py
.venv\Scripts\python.exe app.py
```

Der Server läuft auf `http://localhost:5000`. `seed.py` lädt Beispieldaten, wenn die Datenbank leer ist. Die API, die Migrationen und das Seed-Skript verwenden standardmäßig `instance/buecherei.sqlite3`. Ein anderer Pfad lässt sich über `BUECHEREI_DB` setzen.

## Endpunkte

| Methode | Pfad | Funktion |
| --- | --- | --- |
| `GET` | `/api/buecher` | Alle Bücher |
| `GET` | `/api/buecher/<id>` | Buch-Detail |
| `POST` | `/api/buecher` | Buch anlegen |
| `PUT` | `/api/buecher/<id>` | Buch teilweise aktualisieren |
| `DELETE` | `/api/buecher/<id>` | Buch aus dem Katalog entfernen, bei aktiver Ausleihe `409` |
| `GET` | `/api/ausleihen` | Ausleihen-Liste |

Die API berechnet `verfuegbar` aus den aktiven Ausleihen. Im Buch-JSON bleibt `autor` der Anzeigename und `autor_id` enthält die ID.
