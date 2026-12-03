# Frontend (Vue 3)

Bücherei-Portal mit Listenansicht, Detailansicht und Formularen zum Anlegen und Ändern von Büchern. Löschen geht direkt aus der Tabelle.

## Start

```bash
npm install
npm run dev
```

Danach: `http://localhost:5173`. Für echte Daten zusätzlich das Backend auf Port 5000 starten.

## Design und Barrierefreiheit (F6)

Die Grund-Styles stehen in `src/style.css`, Ergänzungen für Layout und Bedienung in `src/layout.css` (wird in `main.js` danach geladen).

- **Schmale Bildschirme (unter 720 px):** Kopfzeile und Seitenränder werden kompakter, Seitenkopf und Detailfelder stehen untereinander. Breite Tabellen scrollen innerhalb ihrer Karte; die Seite selbst läuft nie seitlich über.
- **Tastatur:** Jedes fokussierbare Element bekommt bei Tastatur-Bedienung einen gelben Rahmen (`:focus-visible`). Der erste Tab zeigt „Zum Inhalt springen“, das den Fokus direkt auf den Hauptinhalt setzt.
- **Screenreader:** Navigation mit `aria-label`, Formularfelder mit verknüpften Beschriftungen und Fehlermeldungen (siehe F4).
- Noch offen: Farben/Kontraste prüfen, Typografie und Abstände vereinheitlichen.

## Ansichten

| Route | Ansicht | Inhalt |
| --- | --- | --- |
| `/buecher` | `BuecherListeView` | Tabelle mit Suche, Genre-Filter, Sortierung und Pagination; Aktionen: Details / Ändern / Löschen |
| `/buecher/neu` | `BuchFormView` | Neues Buch anlegen |
| `/buecher/:id` | `BuchDetailView` | Details, Ändern/Löschen, Ausleihen-Historie mit Status (Aktiv / Überfällig / Zurückgegeben) |
| `/buecher/:id/bearbeiten` | `BuchFormView` | Buch ändern |
| `/ausleihen` | `AusleihenView` | Liste der Ausleihen |

## Hilfsfunktionen

`src/utils/ausleihe.js` – `ausleihStatus()` berechnet aus `rueckgabe_am` und `zurueckgegeben_am` den Status einer Ausleihe, `formatiereDatum()` zeigt ISO-Daten als `TT.MM.JJJJ`. Wird in der Detailansicht genutzt und ist für die Ausleihen-UI (F5) gedacht.

## Datenbindung

Alle Views holen ihre Daten ausschließlich über die async-Funktionen in `src/api/buecher.js`:

| Funktion | Request |
| --- | --- |
| `ladeBuecher(params)` | `GET /api/buecher` |
| `ladeBuch(id)` | `GET /api/buecher/<id>` |
| `legeBuchAn(daten)` | `POST /api/buecher` |
| `aendereBuch(id, daten)` | `PUT /api/buecher/<id>` |
| `loescheBuch(id)` | `DELETE /api/buecher/<id>` |
| `ladeAusleihen()` | `GET /api/ausleihen` |

- `USE_MOCK = false` (Standard): Requests gehen über `src/api/client.js` an Flask. Der Vite-Proxy in `vite.config.js` leitet `/api` an `http://localhost:5000` weiter.
- `USE_MOCK = true`: lokale Mock-Daten, zum Arbeiten ohne Backend.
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

## Offen

- [x] Mock-Store durch HTTP-Calls ersetzen (F1)
- [x] Lade- und Fehlerzustände in den Views anzeigen (F1)
- [x] Suche, Filter, Sortierung, Pagination in der Liste (F2) – vorerst im Frontend, bis Backend B4 die Listenantwort liefert
- [ ] Formular-Validierung pro Feld (F4)
- [ ] Ausleihen anlegen, zurückgeben, verlängern (F5, braucht Backend B3)
- [ ] Responsive Layout und Barrierefreiheit (F6)

## Listenansicht: URL-Parameter

Der Zustand der Liste steht in der URL, damit Links und der Zurück-Button funktionieren:

| Parameter | Werte | Standard |
| --- | --- | --- |
| `suchbegriff` | Text, sucht in Titel und Autor:in | – |
| `genre` | exakter Genre-Name | alle |
| `sortierung` | `id`, `titel`, `autor`, `genre`, `erscheinungsjahr` | `id` |
| `richtung` | `ab` für absteigend | aufsteigend |
| `seite` | Seitennummer ab 1, 10 Bücher pro Seite | `1` |

Die Namen entsprechen `docs/API_VERTRAG.md`, Abschnitt 4. `suchbegriff` und `genre` filtert seit B4 das Backend (casefold, z. B. „STRASSE“ findet „Straße“); im API-Modus übernimmt `src/api/buecher.js` dessen Ergebnis unverändert, nur der Mock-Modus filtert selbst. Sortierung und Seiten laufen noch im Frontend – Umstellung auf die Listenantwort folgt.
