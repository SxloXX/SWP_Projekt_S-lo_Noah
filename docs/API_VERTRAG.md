# API-Vertrag – Bücherei-Portal

Stand: 2026-12-02 · **Entwurf von Noah, Reviews von Sülo eingearbeitet (PR #2)**

Dieses Dokument legt fest, wie Frontend (Vue) und Backend (Flask) miteinander sprechen. Beide Seiten bauen gegen diesen Vertrag; Änderungen nur per PR mit Review des anderen. Das Datenmodell selbst (Tabellen, Beziehungen, Migrationen) beschreibt Sülo in `docs/DATENMODELL.md`.

Legende: ✅ = so schon im Backend umgesetzt (Stand GitHub `develop`) · 🆕 = neu, muss noch gebaut werden (Paket in Klammern)

## 1. Allgemeines

- Basis-Pfad: `/api` (Vite-Proxy leitet im Dev-Modus an `http://localhost:5000` weiter)
- Format: JSON, UTF-8, Feldnamen in `snake_case` auf Deutsch ohne Umlaute (`erscheinungsjahr`, `rueckgabe_am`)
- Datumsfelder: ISO-Format `YYYY-MM-DD` als String
- IDs: positive Ganzzahlen, vom Backend vergeben
- Antworten unter `/api` haben einen JSON-Body – **Ausnahme: `204 No Content` hat einen leeren Body** (z. B. nach `DELETE`).
- Auch API-Fehler sind JSON im Fehlerformat (Abschnitt 5), einschließlich Routingfehlern wie unbekannter Pfad (`404`) oder falscher Methode (`405`). Dafür braucht Flask eigene Error-Handler 🆕 (B4)

## 2. Ressourcen

### Buch

```json
{
  "id": 1,
  "titel": "Der Zauberberg",
  "autor": "Thomas Mann",
  "autor_id": 1,
  "isbn": "978-3-16-148410-0",
  "erscheinungsjahr": 1924,
  "genre": "Roman",
  "verfuegbar": false
}
```

(Im Beispiel `false`, weil die Ausleihe unten für dieses Buch noch offen ist.)

| Feld | Typ | Pflicht beim Anlegen | Regeln |
| --- | --- | --- | --- |
| `id` | int | – (vom Backend) | nur lesend |
| `titel` | string | ja | 1–200 Zeichen, nicht nur Leerzeichen |
| `autor` | string | ja | 1–200 Zeichen; **bleibt der Anzeigename** – `POST`/`PUT` nehmen weiterhin den Namen entgegen, das Backend ordnet ihn der Autor:in zu |
| `autor_id` | int | – | nur lesend, Fremdschlüssel auf Autor:in 🆕 (B1) |
| `isbn` | string | nein | leer oder ISBN-10/13 (Bindestriche erlaubt) |
| `erscheinungsjahr` | int \| null | nein | 0 bis aktuelles Jahr |
| `genre` | string | nein | frei, max. 50 Zeichen |
| `verfuegbar` | bool | – | **nur lesend, vom Backend berechnet**: `true`, wenn das Buch keine offene Ausleihe hat. Wird in `POST`/`PUT` ignoriert 🆕 (B2) |

### Ausleihe

```json
{
  "id": 2,
  "buch_id": 1,
  "mitglied": "Jonas Weber",
  "mitglied_id": 2,
  "ausgeliehen_am": "2026-11-01",
  "rueckgabe_am": "2026-11-29",
  "zurueckgegeben_am": null,
  "verlaengerungen": 0
}
```

| Feld | Typ | Regeln |
| --- | --- | --- |
| `buch_id` | int | muss existieren |
| `mitglied` | string | Anzeigename (bleibt für die Liste erhalten) |
| `mitglied_id` | int | 🆕 (B1) |
| `ausgeliehen_am` | date | vom Backend gesetzt (heute) |
| `rueckgabe_am` | date | Fälligkeitstag, siehe Fristen unten |
| `zurueckgegeben_am` | date \| null | 🆕 (B3) – `null` = Ausleihe ist **offen** |
| `verlaengerungen` | int | 🆕 (B3) – 0 bis 2 |

**Offen, aktiv, überfällig:**

- Eine Ausleihe ist **offen**, solange `zurueckgegeben_am` `null` ist – auch wenn sie überfällig ist.
- **Überfällig** = offen und heute liegt nach `rueckgabe_am`. Das ist ein Anzeige-Status im Frontend, kein eigenes Feld.
- Pro Buch gibt es höchstens **eine** offene Ausleihe. Das Backend sichert das zusätzlich in der Datenbank ab (z. B. eindeutiger Teilindex auf `buch_id` für offene Ausleihen, siehe `docs/DATENMODELL.md`).

**Fristen:**

- Leihfrist: **28 Kalendertage** ab `ausgeliehen_am`. Der Fälligkeitstag zählt noch mit (2026-11-01 → fällig am 2026-11-29).
- Verlängerung: **+14 Kalendertage ab dem bisherigen `rueckgabe_am`**, höchstens **2-mal**.
- Auch eine **überfällige**, noch offene Ausleihe darf verlängert werden (sofern < 2 Verlängerungen).

### Autor:in 🆕 (B3)

```json
{ "id": 1, "name": "Thomas Mann" }
```

### Mitglied 🆕 (B3)

```json
{ "id": 1, "name": "Anna Schmidt", "email": "anna@example.org" }
```

## 3. Endpunkte

### Bücher

| Methode | Pfad | Antwort | Fehler | Stand |
| --- | --- | --- | --- | --- |
| `GET` | `/api/buecher` | `200` Liste bzw. Listenantwort (siehe 4) | `400` ungültige Parameter | ✅ als reine Liste · 🆕 Filter/Listenantwort (B4) |
| `GET` | `/api/buecher/<id>` | `200` Buch | `404` | ✅ |
| `POST` | `/api/buecher` | `201` angelegtes Buch | `400` Validierung | ✅ (Validierung nur titel/autor) |
| `PUT` | `/api/buecher/<id>` | `200` geändertes Buch | `400`, `404` | ✅ (ohne Validierung) |
| `DELETE` | `/api/buecher/<id>` | `204` leer | `404`, `409` offene Ausleihe | ✅ ohne `409` · 🆕 `409` (B4) |

`PUT` ist ein Teil-Update: nur mitgeschickte Felder werden geändert. `verfuegbar` und `autor_id` werden ignoriert.

### Ausleihen

| Methode | Pfad | Body | Antwort | Fehler | Stand |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/ausleihen?buch_id=&aktiv=` | – | `200` Liste von Ausleihen | `400` | ✅ ohne Filter · 🆕 Filter (B3) |
| `POST` | `/api/ausleihen` | `{ "buch_id": 1, "mitglied_id": 2 }` | `201` Ausleihe | `400`, `404` Buch/Mitglied, `409` Buch hat schon eine offene Ausleihe | 🆕 (B3) |
| `PUT` | `/api/ausleihen/<id>/rueckgabe` | – | `200` Ausleihe mit `zurueckgegeben_am` | `404`, `409` schon zurückgegeben | 🆕 (B3) |
| `PUT` | `/api/ausleihen/<id>/verlaengerung` | – | `200` Ausleihe, `rueckgabe_am` + 14 Tage | `404`, `409` max. Verlängerungen erreicht oder schon zurückgegeben | 🆕 (B3) |

Filter für `GET /api/ausleihen`:

| Parameter | Wirkung |
| --- | --- |
| ohne `aktiv` | gesamte Historie (offene und zurückgegebene) |
| `aktiv=true` | nur offene Ausleihen |
| `aktiv=false` | nur zurückgegebene Ausleihen |
| `buch_id=<id>` | nur Ausleihen dieses Buchs, kombinierbar mit `aktiv` |

### Stammdaten

| Methode | Pfad | Antwort | Stand |
| --- | --- | --- | --- |
| `GET` | `/api/autoren` | `200` Liste von Autor:innen | 🆕 (B3) |
| `GET` | `/api/mitglieder` | `200` Liste von Mitgliedern | 🆕 (B3) |

## 4. Liste `/api/buecher`: Filter, Sortierung, Seiten 🆕 (B4)

Query-Parameter (alle optional):

| Parameter | Bedeutung | Standard |
| --- | --- | --- |
| `suchbegriff` | Teilstring in `titel` oder `autor`, ohne Groß-/Kleinschreibung (`casefold`, siehe 4.5); `%` und `_` zählen als normale Zeichen | – |
| `genre` | exakter Genre-Name | – |
| `sortierung` | erlaubt: `id`, `titel`, `autor`, `genre`, `erscheinungsjahr` – alles andere → `400` | `id` |
| `richtung` | `auf` oder `ab` | `auf` |
| `seite` | Seitennummer ab 1 | `1` |
| `pro_seite` | Einträge pro Seite, 1–100 | `10` |

Ein Parameter darf nur einmal vorkommen; bei doppelten Werten gilt der erste (so macht es auch das Frontend mit seiner URL).

**Übergangsregel (Antwortformat):**

- Anfrage **ohne** `sortierung`, `richtung`, `seite` und `pro_seite` → weiterhin ein **Array** von Büchern (wie heute; `suchbegriff`/`genre` filtern dieses Array).
- Anfrage **mit** mindestens einem dieser vier Parameter → **Listenantwort mit Metadaten**:

```json
{
  "ergebnisse": [ { "id": 1, "titel": "Der Zauberberg", "...": "..." } ],
  "gesamt": 3,
  "seite": 1,
  "pro_seite": 10
}
```

Sobald alle Aufrufer umgestellt und gemeinsam getestet sind, liefert `/api/buecher` nur noch die Listenantwort – das wird hier dann als Änderung vermerkt.

**Reihenfolge und Sortierregeln:**

1. Erst filtern (`suchbegriff`, `genre`), dann sortieren, dann paginieren (`LIMIT`/`OFFSET`).
2. `gesamt` = Anzahl aller Treffer **nach Filter, vor `LIMIT`/`OFFSET`**.
3. `id` ist immer zweites Sortierkriterium, damit Seiten stabil bleiben.
4. Leere Werte (`null`, `""`) stehen unabhängig von der Richtung immer am Ende.
5. **Textsortierung (Suche und Sortierung):** ohne Groß-/Kleinschreibung über Pythons `str.casefold()`, als SQLite-Funktion `casefold` registriert (B4). Das gilt **auch für Umlaute** (Ä = ä, Ö = ö, Ü = ü, ß = ss). Danach wird nach Zeichenwert sortiert: Umlaute stehen deshalb **hinter z** („Ärger“ nach „Zebra“), und Zahlen in Texten werden nicht numerisch verglichen. Das ist so gewollt – keine „deutsche“ Sortierung. Das Frontend übernimmt nach B4 die Reihenfolge des Backends, statt selbst zu sortieren. *(Geändert nach Review von PR #9; ursprünglich war `COLLATE NOCASE` vorgesehen, das nur ASCII-Buchstaben gleich behandelt.)*
6. Seite außerhalb des Bereichs → `200` mit leerem `ergebnisse`, kein Fehler.

**Frontend-Stand (F2):** Die Liste schickt aktuell nur `suchbegriff` und `genre` an Flask und filtert zusätzlich selbst. `sortierung`, `richtung` und `seite` stehen nur in der Browser-URL und werden im Frontend ausgewertet (deutsche Sortierung mit numerischem Vergleich). Nach B4 werden die Frontend-Fallbacks in `frontend/src/api/buecher.js` und `BuecherListeView.vue` entfernt und die Listenantwort genutzt.

## 5. Fehlerformat

Jede Fehlerantwort hat denselben Aufbau:

```json
{
  "fehler": "Titel und Autor:in sind Pflichtfelder",
  "felder": {
    "titel": "darf nicht leer sein",
    "erscheinungsjahr": "muss zwischen 0 und 2026 liegen"
  }
}
```

- `fehler` (Pflicht): kurze Meldung, wird im Frontend direkt angezeigt ✅
- `felder` (optional, nur bei `400`): Fehler pro Feld 🆕 (B4). Schlüssel sind Formularfelder **oder ungültige Query-Parameter**, z. B. `{ "sortierung": "unbekanntes Feld" }`.

| Code | Wann |
| --- | --- |
| `200` | Lesen/Ändern erfolgreich |
| `201` | Angelegt |
| `204` | Gelöscht (leerer Body) |
| `400` | Validierung fehlgeschlagen oder ungültiger Query-Parameter |
| `404` | Ressource oder Pfad nicht gefunden (immer als JSON) |
| `405` | Methode für diesen Pfad nicht erlaubt (immer als JSON) |
| `409` | Konflikt mit dem aktuellen Zustand (Buch hat offene Ausleihe, schon ausgeliehen, schon zurückgegeben, max. Verlängerungen) |
| `500` | Unerwarteter Serverfehler – Frontend zeigt „Serverfehler … Läuft das Backend?“ |

Das Frontend unterscheidet Fehler über den HTTP-Status (`ApiFehler.status` in `frontend/src/api/client.js`), nicht über den Meldungstext.

## 6. Entscheidungen

Ursprünglich offene Fragen, beantwortet von Sülo im Review zu PR #2 (2026-12-02):

| # | Frage | Entscheidung | Folge |
| --- | --- | --- | --- |
| 1 | `verfuegbar` berechnen statt speichern? | **Ja**, serverseitig aus offenen Ausleihen; überfällig bleibt offen bis zur Rückgabe | Backend B2; Frontend entfernt die Checkbox „Verfügbar“ aus dem Formular, sobald das Backend rechnet |
| 2 | `autor` als String oder Objekt/ID? | **String bleibt** Anzeigename, `autor_id` kommt als Lesefeld dazu; `POST`/`PUT` weiter mit Namen | keine Änderung im Frontend nötig |
| 3 | Ausleihfrist und Verlängerung? | **28 Kalendertage**, je Verlängerung **+14 ab bisheriger Frist**, **max. 2**, Fälligkeitstag inklusive, auch überfällige offene Ausleihen verlängerbar | Backend B3, Frontend F5 |
| 4 | Sortierung im Backend? | **Ja, mit B4**: erst filtern und sortieren, dann paginieren; feste Feldliste, `id` als zweites Kriterium, leere Werte am Ende | Textsortierung siehe 4.5; Frontend stellt nach B4 um |
