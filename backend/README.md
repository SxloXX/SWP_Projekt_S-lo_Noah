# Backend (Flask)

Die API des Bücherei-Portals verwendet SQLite. Die Daten bleiben zwischen Neustarts erhalten.

## Start

Im Ordner `backend` ausführen:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe seed.py
.\.venv\Scripts\python.exe app.py
```

Der Server läuft auf `http://localhost:5000`. `seed.py` lädt Beispieldaten, wenn die Datenbank leer ist. Die API, die Migrationen und das Seed-Skript verwenden standardmäßig `instance/buecherei.sqlite3`. Ein anderer Pfad lässt sich über `BUECHEREI_DB` setzen.

## Bücher

| Methode | Pfad | Erfolg | Fehler |
| --- | --- | --- | --- |
| `GET` | `/api/buecher` | `200` Buchliste | `400` Abfrageparameter ungültig |
| `GET` | `/api/buecher/<id>` | `200` Buch | `404` Buch fehlt |
| `POST` | `/api/buecher` | `201` angelegtes Buch | `400` Buchdaten ungültig |
| `PUT` | `/api/buecher/<id>` | `200` geändertes Buch | `400` Buchdaten ungültig, `404` Buch fehlt |
| `DELETE` | `/api/buecher/<id>` | `204` aus Katalog entfernt | `404` Buch fehlt, `409` aktive Ausleihe |

Beim Anlegen sind `titel` und `autor` Pflichtfelder mit je 1 bis 200 Zeichen. Optional sind `genre` (max. 50 Zeichen), `isbn` (leer oder ISBN-10/13-Format, Bindestriche erlaubt) und `erscheinungsjahr` (Ganzzahl von 0 bis zum aktuellen Jahr oder `null`). `PUT` ändert die übermittelten Felder. Im Buch-JSON bleibt `autor` der Anzeigename und `autor_id` enthält die ID. `verfuegbar` ist ein berechnetes Feld aus den aktiven Ausleihen. Frühere Ausleihen bleiben nach dem Entfernen eines Buchs aus dem Katalog abrufbar.

### Buchliste filtern und in Seiten abrufen

| Parameter | Bedeutung | Standard |
| --- | --- | --- |
| `suchbegriff` | Teilstring in Titel oder Autorenname, Groß-/Kleinschreibung egal | – |
| `genre` | Exakter Genre-Name | – |
| `sortierung` | `id`, `titel`, `autor`, `genre` oder `erscheinungsjahr` | `id` |
| `richtung` | `auf` oder `ab` | `auf` |
| `seite` | Ganzzahl ab 1 | `1` |
| `pro_seite` | Ganzzahl von 1 bis 100 | `10` |

Für den vorhandenen Frontend-Client geben einfache Abfragen ein JSON-Array zurück. Sobald `seite`, `pro_seite`, `sortierung` oder `richtung` übergeben wird, enthält die Antwort `ergebnisse`, `gesamt`, `seite` und `pro_seite`. Zum Beispiel liefert `GET /api/buecher?genre=Roman&seite=1&pro_seite=5` die ersten fünf Romane. `gesamt` zählt alle Treffer der Filterung. Liegt die Seite außerhalb des Bereichs, ist `ergebnisse` leer. Leere Genre- oder Jahreswerte stehen beim Sortieren am Ende.

## Ausleihen und Stammdaten

| Methode | Pfad | Erfolg | Fehler |
| --- | --- | --- | --- |
| `GET` | `/api/ausleihen` | `200` Ausleihen | `400` Filter ungültig |
| `POST` | `/api/ausleihen` | `201` neue Ausleihe | `400` Daten ungültig, `404` Buch oder Mitglied fehlt, `409` Buch bereits ausgeliehen |
| `PUT` | `/api/ausleihen/<id>/rueckgabe` | `200` Ausleihe mit Rückgabedatum | `404` Ausleihe fehlt, `409` bereits zurückgegeben |
| `PUT` | `/api/ausleihen/<id>/verlaengerung` | `200` verlängerte Ausleihe | `404` Ausleihe fehlt, `409` bereits zurückgegeben oder Verlängerungslimit erreicht |
| `GET` | `/api/autoren` | `200` Liste mit ID und Name | |
| `GET` | `/api/mitglieder` | `200` Liste mit ID, Name und E-Mail | |

Die Liste der Ausleihen kann nach `buch_id` und `aktiv=true` oder `aktiv=false` gefiltert werden. Eine neue Ausleihe benötigt `buch_id` und `mitglied_id` als positive Ganzzahlen. Die Frist beträgt 28 Tage ab Ausleihe, jede der maximal zwei Verlängerungen fügt 14 Tage hinzu. Datumswerte haben das Format `YYYY-MM-DD`. Solange `zurueckgegeben_am` den Wert `null` hat, ist eine Ausleihe aktiv.

Fehlerantworten enthalten `fehler` mit einer Meldung. Bei ungültigen Feldern oder Abfrageparametern enthält `felder` zusätzlich Meldungen pro Feld.

## Tests

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m pytest
```

Die Tests wenden die Alembic-Migration auf jeweils eine temporäre SQLite-Datei an und prüfen Katalog, Ausleihen, Fehlercodes und konkurrierende Ausleihversuche.
