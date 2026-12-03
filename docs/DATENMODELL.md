# Datenmodell des Bücherei-Portals

| Tabelle | Felder und Beziehungen |
| --- | --- |
| `autoren` | `id`, eindeutiger `name` |
| `buecher` | `id`, `titel`, `autor_id` → `autoren`, `isbn`, optionales `erscheinungsjahr`, `genre`, `geloescht` |
| `mitglieder` | `id`, `name`, eindeutige `email` |
| `ausleihen` | `id`, `buch_id` → `buecher`, `mitglied_id` → `mitglieder`, `ausgeliehen_am`, `rueckgabe_am`, optionales `zurueckgegeben_am`, `verlaengerungen` |

Eine Ausleihe ist aktiv, solange `zurueckgegeben_am` leer ist. Ein eindeutiger Teilindex erzwingt höchstens eine aktive Ausleihe pro Buch. Daraus kann die API die Verfügbarkeit berechnen. Mit `geloescht` lässt sich ein Buch aus dem Katalog entfernen, während frühere Ausleihen referenzierbar bleiben.

SQLite verwendet standardmäßig `backend/instance/buecherei.sqlite3`. Über `BUECHEREI_DB` kann eine andere Datei verwendet werden. Aus dem Ordner `backend` das Schema mit `python -m alembic upgrade head` anwenden und für die lokale Entwicklung bei Bedarf `python seed.py` ausführen.
