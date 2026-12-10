# Frontend (Vue 3)

Bücherei-Portal mit Listenansicht, Detailansicht und Formularen zum Anlegen und Ändern von Büchern. Löschen geht direkt aus der Tabelle.

## Start

```bash
npm install
npm run dev
```

Danach: `http://localhost:5173`. Für echte Daten zusätzlich das Backend auf Port 5000 starten.

## Tests

```bash
npm test            # alle Tests einmal
npm run test:watch  # läuft weiter und testet bei jeder Änderung neu
```

Die Tests liegen in `tests/` und laufen mit [Vitest](https://vitest.dev). Ein Backend ist nicht nötig: `jsdom` stellt den Browser nach, `fakeBackend()` aus `tests/hilfen.js` antwortet anstelle von Flask. Node: aktuelle Version 22 (ab 22.22.2) oder 24 (ab 24.15). Für `npm run dev` und `npm run build` reicht weiterhin auch eine ältere.

| Datei | Prüft |
| --- | --- |
| `ausleihe.test.js` | Fristen, Status (aktiv, überfällig, zurückgegeben), Datumsanzeige |
| `buchValidierung.test.js` | Pflichtfelder, ISBN, Jahr, Textlängen |
| `api.test.js` | Requests und Fehlerbehandlung des API-Clients |
| `mock.test.js` | Mock-Modus verhält sich wie das Backend |
| `buchFormular.test.js` | Anlegen und Ändern, Fehler am Feld, Fokus |
| `buecherListe.test.js` | Suche, Sortierung, Seiten, Löschen |
| `ausleihen.test.js` | Ausleihen, Verlängern, Zurückgeben, Filter, Meldungen |

Das Datum ist in allen Tests fest der 10.12.2026 (`tests/setup.js`).

## Design und Barrierefreiheit (F6)

Die Grund-Styles stehen in `src/style.css`, Ergänzungen für Layout und Bedienung in `src/layout.css` (wird in `main.js` danach geladen).

- **Schmale Bildschirme (unter 720 px):** Kopfzeile und Seitenränder werden kompakter, Seitenkopf und Detailfelder stehen untereinander.
- **Breite Tabellen** stehen in einem `<div class="tabellenrahmen">` und scrollen darin; die Seite selbst läuft nie seitlich über, Suche und Filter bleiben stehen. Unter 960 px bleibt die Spalte mit der Klasse `spalte-fest` (Titel, Buch oder Mitglied) links sichtbar.
- **Farben, Schriftgrößen und Ecken** sind CSS-Variablen in `:root` (`style.css`). Neue Styles nehmen diese Variablen statt eigener Werte.
- **Kontraste** nach WCAG AA: Text mindestens 4,5:1 auf Weiß und auf dem Seitenhintergrund, Ränder von Eingabefeldern und Fokusrahmen mindestens 3:1.
- **Tastatur:** Jedes fokussierbare Element bekommt bei Tastatur-Bedienung einen bernsteinfarbenen Rahmen (`:focus-visible`, im dunklen Header heller). Der erste Tab zeigt „Zum Inhalt springen“, das den Fokus direkt auf den Hauptinhalt setzt.
- **Screenreader:** Navigation mit `aria-label`, Formularfelder mit verknüpften Beschriftungen und Fehlermeldungen (siehe F4). Alle Fehlermeldungen haben `role="alert"`.

## Ansichten

| Route | Ansicht | Inhalt |
| --- | --- | --- |
| `/buecher` | `BuecherListeView` | Tabelle mit Suche, Genre-Filter, Sortierung und Pagination; Aktionen: Details / Ändern / Löschen |
| `/buecher/neu` | `BuchFormView` | Neues Buch anlegen |
| `/buecher/:id` | `BuchDetailView` | Details, Ändern/Löschen, Ausleihen an ein Mitglied, Ausleihen-Historie mit Status (Aktiv / Überfällig / Zurückgegeben), Zurückgeben/Verlängern |
| `/buecher/:id/bearbeiten` | `BuchFormView` | Buch ändern |
| `/ausleihen` | `AusleihenView` | Tabelle der Ausleihen mit Filter Offen/Alle; Aktionen: Zurückgeben / Verlängern |

## Hilfsfunktionen

`src/utils/ausleihe.js` – `ausleihStatus()` berechnet aus `rueckgabe_am` und `zurueckgegeben_am` den Status einer Ausleihe, `istOffen()` prüft auf eine fehlende Rückgabe, `formatiereDatum()` zeigt ISO-Daten als `TT.MM.JJJJ`. Dazu die Fristen aus dem API-Vertrag als Konstanten (`LEIHFRIST_TAGE`, `VERLAENGERUNG_TAGE`, `MAX_VERLAENGERUNGEN`); verbindlich rechnet das Backend.

## Datenbindung

Alle Views holen ihre Daten ausschließlich über die async-Funktionen in `src/api/buecher.js`:

| Funktion | Request |
| --- | --- |
| `ladeBuecher(params)` | `GET /api/buecher` (alle Treffer als Array) |
| `ladeBuecherSeite(params)` | `GET /api/buecher?sortierung=&richtung=&seite=&pro_seite=` (eine Seite mit `gesamt`) |
| `ladeBuch(id)` | `GET /api/buecher/<id>` |
| `legeBuchAn(daten)` | `POST /api/buecher` |
| `aendereBuch(id, daten)` | `PUT /api/buecher/<id>` |
| `loescheBuch(id)` | `DELETE /api/buecher/<id>` |
| `ladeAusleihen({ buch_id, aktiv })` | `GET /api/ausleihen?buch_id=&aktiv=` (beide optional) |
| `leiheBuchAus({ buch_id, mitglied_id })` | `POST /api/ausleihen` |
| `gibAusleiheZurueck(id)` | `PUT /api/ausleihen/<id>/rueckgabe` |
| `verlaengereAusleihe(id)` | `PUT /api/ausleihen/<id>/verlaengerung` |
| `ladeMitglieder()` | `GET /api/mitglieder` |

- `USE_MOCK = false` (Standard): Requests gehen über `src/api/client.js` an Flask. Der Vite-Proxy in `vite.config.js` leitet `/api` an `http://localhost:5000` weiter.
- `USE_MOCK = true`: lokale Mock-Daten, zum Arbeiten ohne Backend. Für Ausleihen gelten dieselben Fristen und 404/409-Fehler wie im Backend; `verfuegbar` wird aus den offenen Ausleihen berechnet.
- Jede View zeigt einen Lade- und einen Fehlerzustand. Ist das Backend nicht erreichbar, erscheint „Serverfehler … Läuft das Backend?“.

## Formulare: Anlegen und Ändern (F4)

`BuchFormView` prüft die Eingaben vor dem Speichern mit `src/utils/buchValidierung.js` – nach denselben Regeln wie das Backend (`backend/api/buchdaten.py`, API-Vertrag Abschnitt 2):

| Feld | Regel |
| --- | --- |
| Titel, Autor:in | Pflicht, höchstens 200 Zeichen |
| ISBN | leer oder ISBN-10/13, Bindestriche erlaubt, ISBN-10 darf auf `X` enden |
| Erscheinungsjahr | leer oder ganze Zahl von 0 bis zum aktuellen Jahr (0 wird als 0 gespeichert, nicht als „leer“) |
| Genre | höchstens 50 Zeichen |

- Fehler stehen **unter dem jeweiligen Feld**; das Feld ist rot markiert (`aria-invalid`) und per `aria-describedby` mit der Meldung verknüpft. Beim Tippen verschwindet die Meldung.
- Antwortet das Backend mit `400` und `{ fehler, felder }`, landen die Meldungen ebenfalls am passenden Feld (`ApiFehler.felder` aus `src/api/client.js`). Unbekannte Feldnamen erscheinen in der Meldung oben.
- Nach einem Fehler springt der Fokus auf das erste fehlerhafte Feld.
- Das Formular nutzt `novalidate`, damit statt Browser-Pop-ups die eigenen Meldungen erscheinen.
- Keine Checkbox „Verfügbar“: Das Backend berechnet `verfuegbar` aus den offenen Ausleihen (B2), das Formular schickt das Feld nicht mit.

## Ausleihen (F5)

| Baustein | Aufgabe |
| --- | --- |
| `components/AusleihFormular.vue` | Mitglied auswählen und ausleihen; nur auf der Detailseite eines verfügbaren Buchs |
| `components/AusleihenTabelle.vue` | Tabelle mit Status, Zurückgeben und Verlängern; auf der Detailseite und unter `/ausleihen` |
| `components/AktionsMeldung.vue` | Erfolgs- oder Fehlermeldung nach einer Aktion |

- **Zurückgeben** fragt vorher nach, weil es sich nicht rückgängig machen lässt. **Verlängern** ist nach 2 Verlängerungen deaktiviert; die Spalte „Verlängert“ zeigt den Stand (z. B. „2 von 2“).
- **Nach jeder Aktion wird neu geladen**, auch nach einem `404` oder `409` – dann war die Anzeige veraltet (z. B. Buch inzwischen an jemand anderen ausgeliehen). Buch und Tabelle bleiben dabei stehen.
- Fehlt die Auswahl oder meldet das Backend `400` für `mitglied_id`, steht der Fehler am Feld. Andere Fehler erscheinen als Meldung mit dem Text des Backends.
- **Barrierefreiheit:** Nach einer Aktion springt der Fokus auf die Meldung (`role="status"` bzw. `role="alert"`), weil der geklickte Knopf verschwunden sein kann. Die Knöpfe nennen per `aria-label` Buch und Mitglied ihrer Zeile.
- **Filter unter `/ausleihen`:** Standard sind offene Ausleihen (`aktiv=true`), die am längsten fällige zuerst. `?anzeige=alle` in der URL zeigt zusätzlich die zurückgegebenen.

## Offen

- [x] Mock-Store durch HTTP-Calls ersetzen (F1)
- [x] Lade- und Fehlerzustände in den Views anzeigen (F1)
- [x] Suche, Filter, Sortierung, Pagination in der Liste (F2) – läuft über die Listenantwort des Backends (B4)
- [x] Formular-Validierung pro Feld (F4)
- [x] Ausleihen anlegen, zurückgeben, verlängern (F5)
- [x] Responsive Layout, Farben, Typografie und Barrierefreiheit (F6)
- [x] Automatische Tests (Vitest)

## Listenansicht: URL-Parameter

Der Zustand der Liste steht in der URL, damit Links und der Zurück-Button funktionieren:

| Parameter | Werte | Standard |
| --- | --- | --- |
| `suchbegriff` | Text, sucht in Titel und Autor:in | – |
| `genre` | exakter Genre-Name | alle |
| `sortierung` | `id`, `titel`, `autor`, `genre`, `erscheinungsjahr` | `id` |
| `richtung` | `ab` für absteigend | aufsteigend |
| `seite` | Seitennummer ab 1, 10 Bücher pro Seite | `1` |

Die Namen entsprechen `docs/API_VERTRAG.md`, Abschnitt 4. Filtern, Sortieren und Seiten übernimmt das Backend (B4):

- **Reihenfolge** laut Vertrag 4.5: ohne Groß-/Kleinschreibung, Umlaute stehen hinter z („Ärger“ nach „Zebra“), „Band 10“ steht vor „Band 2“. Leere Werte stehen immer am Ende. Das ist so gewollt.
- **Ungültige Werte** in der URL fallen auf den Standard zurück. Eine Seite hinter der letzten springt auf die letzte Seite, auch wenn deren letztes Buch gelöscht wurde.
- **Beim Blättern und Sortieren** bleibt die Tabelle bis zur neuen Antwort stehen (`aria-busy`), damit der Fokus auf dem geklickten Knopf bleibt.
- **Mock-Modus:** liefert dasselbe Format und dieselbe Reihenfolge wie das Backend.
