# Agent-Übergabe – Bücherei-Portal

Stand: 2026-12-10

Dieses Dokument übergibt den kompletten Projektstand an einen neuen Agenten oder an Sülo. Bitte zusätzlich `README.md`, `CONTRIBUTING.md`, `docs/ARBEITSTEILUNG.md` und – sobald gemergt – `docs/API_VERTRAG.md` lesen.

> **Regel für Agenten:** Nach jedem Arbeitsblock die betroffenen `.md`-Dateien mitziehen (dieses Handoff, `README.md`, `frontend/README.md`, Fortschritt in `docs/ARBEITSTEILUNG.md`, `docs/API_VERTRAG.md` bei API-Annahmen). Feature-Doku gehört in den Feature-Branch, Projekt-Doku auf einen `docs/*`-Branch.

## 1. Projekt und Ort

- **Lokaler Pfad:** `C:\Users\noahbaumann\SWP_Projekt_S-lo_Noah`
- **Remote (`origin`):** `https://github.com/SxloXX/SWP_Projekt_S-lo_Noah.git`
- **Ziel:** Bücherei-Portal. Flask-Webserver liefert Daten, Vue 3 stellt sie dar (Listenansicht, Detailansicht, Anlegen/Ändern/Löschen, Tabellen und Listen).
- **Datenbindung:** Noch keine Datenbank. Das Backend liefert In-Memory-Mock-Daten (`backend/api/data.py`). Das Frontend holt sie inzwischen **echt über die Flask-API** (`USE_MOCK = false`, auf den Feature-Branches – siehe 3).

## 2. Rollen

| Developer | Verantwortung | Besitzt |
| --- | --- | --- |
| **Noah** (der User) | Frontend & Design | `frontend/**` |
| **Sülo** | Backend & Daten | `backend/**` |
| **Beide** | Vertrag, Doku, Reviews | `docs/**`, `README.md`, `CONTRIBUTING.md` |

## 3. Branch-Stand

| Branch | Basis | Stand | Inhalt | PR |
| --- | --- | --- | --- | --- |
| `main` | – | Release – Hash mit `git log` prüfen | Gerüst, Arbeitsteilung, Handoff | – |
| `develop` | – | Integration – Hash mit `git log` prüfen | alles Gemergte | – |
| `feature/frontend-api-binding` | `develop` | `e352575` | **F1 – in `develop` gemergt** | [#1](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/1) ✅ gemergt |
| `feature/frontend-buch-liste` | `develop` | `28f730d` | **F2 – in `develop` gemergt** | [#4](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/4) ✅ gemergt (2026-12-03) |
| `feature/frontend-buch-detail` | `develop` | `822a420` | **F3 – in `develop` gemergt** | [#5](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/5) ✅ gemergt (2026-12-03) |
| `feature/frontend-buch-formulare` | `develop` | `bdab223` | **F4 – in `develop` gemergt** | [#12](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/12) ✅ gemergt (2026-12-03) |
| `feature/frontend-design` | `develop` | `a7e8493` | **F6 Teil 1: responsive Layout (`layout.css`), Fokusrahmen, „Zum Inhalt springen“; Fokus am Hauptinhalt sichtbar** | [#13](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/13) → `develop`, Re-Review durch Sülo offen |
| `feature/frontend-ausleihen` | `develop` | `039afb4` | **F5 Ausleihen-UI: ausleihen, zurückgeben, verlängern, Übersicht mit Filter Offen/Alle** | [#15](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/15) → `develop`, Review durch Sülo offen |
| `feature/frontend-liste-backend` | `develop` | `c35b785` | **Rest von F2: Sortierung und Seiten der Bücherliste vom Backend (B4)** | [#17](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/17) → `develop`, Review durch Sülo offen |
| `feature/frontend-design-2` | #13 + #15 + #17 | `76a30cb` | **F6 Teil 2: Farben als Variablen, Kontraste, Typografie, Tabellen scrollen im eigenen Rahmen** | [#18](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/18) → `develop`, Review durch Sülo offen; **nach #13, #15 und #17 mergen** |
| `feature/frontend-tests` | #18 | `858ee5a` | **Frontend-Tests mit Vitest (67 Tests), Fix für den Mock-Modus der Bücherliste** | [#19](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/19) → `develop`, Review durch Sülo offen; **nach #18 mergen** |
| `docs/api-vertrag` | `develop` | `28387d3` | **API-Vertrag – `casefold()` statt `NOCASE` (Abschnitt 4.5)** | [#2](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/2) ✅ gemergt (2026-12-03) |
| `docs/handoff` | `develop` | dieses Dokument | Handoff + Fortschritt | [#3](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/3), [#11](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/11) ✅ gemergt · Folge-PR für dieses Update |
| `feature/backend-datenmodell` | `develop` | – | B1 Datenmodell, Migration, Seed, `docs/DATENMODELL.md` (Sülo) | [#6](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/6) ✅ approved und gemergt (2026-12-03) |
| `feature/backend-db-binding` | B1 | – | B2 Flask an SQLite (Sülo) | [#7](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/7) ✅ approved und gemergt (2026-12-03), mit Vue-Frontend getestet |
| `feature/backend-ausleihen-api` | B2 | – | B3 Ausleihen + Stammdaten (Sülo) | [#8](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/8) ✅ approved und gemergt (2026-12-03), 31 API-Fälle geprüft |
| `feature/backend-validation-search` | B3 | – | B4 Suche, Pagination, Validierung (Sülo) | [#9](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/9) ✅ approved und gemergt (2026-12-03), F2 läuft unverändert dagegen |
| `feature/backend-tests` | B4 | – | B5 Tests + API-Doku (Sülo) | [#10](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/10) ✅ approved und gemergt (2026-12-03), 11 pytest-Tests grün, Mutationsprobe bestanden |

- F2 und F3 bauen auf F1 auf. **Merge-Reihenfolge:** F1 → dann F2 und F3. Vertrag und Handoff unabhängig.
- Seit dem Review werden Branches per **Merge** aktualisiert, nicht per Rebase (kein Force-Push, Review-Kommentare bleiben an ihren Zeilen): `develop` ist in F1 gemergt, F1 in F2 und F3.
- Geprüft mit `git merge-tree`: F2+F3 und die Docs-Branches mergen konfliktfrei. F3 setzt seine CSS-Ergänzungen bewusst in die Mitte von `style.css`, F2 hängt ans Ende an.
- Alle Branches sind gepusht. PRs #1–#5 am 2026-12-02 geöffnet (GitHub-Weboberfläche, `gh` fehlt), Reviewer überall SxloXX (Sülo). Noahs GitHub-Account: `noahbaumi08-boop`.
- #1 und #3 hat Sülo am 2026-12-02 mit Merge-Commit nach `develop` gemergt. `develop` ist danach in F2 und F3 gemergt.
- #4 und #5 zeigen seit 2026-12-02 auf `develop` (von Noah in der Weboberfläche umgestellt – das Basis-Dropdown im neuen PR-Layout ließ sich vom Agenten nicht bedienen) und sind „Ready for review“. Beim Merge wieder **Merge-Commit** verwenden.
- Die Backend-Branches B1–B5 bauen aufeinander auf (Basis laut Stand der Pushes; vor dem Review prüfen).

### Review-Stand (2026-12-03)

**Runde 3 (Sülo, nach Merge von B1–B5 und #2):** Änderungen angefragt, alles umgesetzt und gegen das echte Backend aus `develop` getestet. Jeweils `develop` per Merge eingespielt.

| PR | Wunsch | Umgesetzt in |
| --- | --- | --- |
| #12 F4 | Checkbox „Verfügbar“ und schreibendes `verfuegbar` aus dem Formular entfernen (B2 berechnet den Wert) | `bdab223` |
| #4 F2 | Suche „STRASSE“: B4 findet „Straße“, die zweite Filterung im Frontend entfernte den Treffer → im API-Modus Backend-Ergebnis unverändert übernehmen, Mock-Filter bleibt (mit ß → ss) | `28f730d` |
| #5 F3 | Unbehandelte Promise-Ablehnung bei schnellem Ausleihen-Fehler; Buch verschwand → `Promise.allSettled`, Ausleihen-Fehler nur im Ausleihen-Bereich; Jahr 0 statt „–“ | `822a420` |
| #11 Doku | Vertrags-Stand (`28387d3`, casefold), erledigte Backend-Merges, Status von #5 | `3de58bc` |
| #13 F6 | `#inhalt:focus { outline: none }` versteckte den Fokus nach „Zum Inhalt springen“ → `#inhalt:focus-visible` mit gelbem Rahmen | `a7e8493` |

**Runde 2 (Sülo, 2026-12-02):** #1 und #3 gemergt, #5 bestätigt. Restpunkte umgesetzt:

| PR | Wunsch | Umgesetzt in |
| --- | --- | --- |
| #2 | `COLLATE NOCASE` nur ASCII; 204 mit leerem Body, Fehler inkl. 404/405 als JSON | `222dbf7` |
| #4 | Bei doppelten Parametern zählt der erste auch, wenn er leer ist (`?suchbegriff&suchbegriff=Mann` = keine Suche) | `c55b63a` |
| #5 (Hinweis) | 404 von `/api/ausleihen` ist kein „Buch nicht gefunden“ | `7847329` |
| #4 (eigener Fund beim B2-Test) | Fehlgeschlagenes Löschen (`409`) ließ die ganze Tabelle verschwinden → eigener Fehlerzustand fürs Löschen | `f12f775` |

**Runde 1:** Sülo hat alle PRs mit seinem Agenten reviewt. Alle Punkte sind umgesetzt; die Threads hat Sülo aufgelöst.

| PR | Urteil Sülo | Umgesetzt in |
| --- | --- | --- |
| [#1](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/1) F1 | Änderungen angefragt (4) | `eef75c6` Detail: veraltete Antworten verwerfen, 404 per Status (`ApiFehler`) · `e352575` Formular: Neuladen bei ID-Wechsel, Speichern nur für geladene ID |
| [#2](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/2) Vertrag | Änderungen angefragt (9) + Antworten auf die offenen Fragen | `4ed0505` Entscheidungen, Fristen, Übergangsregel, Sortier- und Fehlerregeln |
| [#3](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/3) Handoff | Kommentar (2) | dieser Commit: F2-Parameter präzisiert, Fortschritt als GitHub-Stand gekennzeichnet |
| [#4](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/4) F2 | Kommentar (2) | `1ac97f6` nur neueste Suchantwort übernehmen, doppelte URL-Parameter normalisieren |
| [#5](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/5) F3 | Kommentar (2) | `93e60eb` (Merge von F1) Bearbeiten/Löschen nur für das Buch der aktuellen Route, Historie mit erfasster ID |

## 4. Was heute gemacht wurde

### F1 – Frontend an Flask-API angebunden (`feature/frontend-api-binding`)

| Commit | Inhalt |
| --- | --- |
| `bf3ede7` | `src/api/client.js`: fetch-Wrapper für `/api` |
| `276d3d4` | `src/api/buecher.js`: async-Service mit `USE_MOCK`-Umschalter |
| `64dac5f` | Bücherliste lädt über den Service |
| `f60084c` | `USE_MOCK = false`; Detail-, Formular- und Ausleihen-View auf async umgestellt (Lade-/Fehlerzustände); alte `useBuecher`/`useAusleihen` entfernt; verständliche Meldung, wenn das Backend nicht läuft |
| `4ae578e` | README + frontend/README auf F1-Stand |

### F2 – Listenansicht (`feature/frontend-buch-liste`)

| Commit | Inhalt |
| --- | --- |
| `6e3fab8` | `filtereBuecher()` filtert auch API-Antworten (Backend ignoriert Filter bis B4); `ladeGenres()` |
| `08bfad8` | Suchfeld (300 ms Debounce), Genre-Dropdown, „Filter zurücksetzen“, Leerzustand |
| `6a72f43` | Sortierbare Spalten (ID, Titel, Autor:in, Genre, Jahr), `aria-sort` |
| `c080843` | Pagination, 10 pro Seite, Seitenbereich-Anzeige |
| `37c7df3` | Doku: URL-Parameter in frontend/README |

Alle Zustände stehen in der URL: `?suchbegriff=&genre=&sortierung=&richtung=ab&seite=`.

### F3 – Detailansicht (`feature/frontend-buch-detail`)

| Commit | Inhalt |
| --- | --- |
| `89c0a05` | Löschen-Button mit Bestätigung auf der Detailseite |
| `48df946` | Ausleihen-Historie als Tabelle, Status-Badges Aktiv / Überfällig / Zurückgegeben, Datum `TT.MM.JJJJ`; Helfer in `src/utils/ausleihe.js` |
| `b50ed73` | Doku in frontend/README |

### F5 – Ausleihen-UI (`feature/frontend-ausleihen`, 2026-12-10)

| Commit | Inhalt |
| --- | --- |
| `9d4b8c8` | `ladeAusleihen({ buch_id, aktiv })`, `ladeMitglieder()` |
| `558c900` | `leiheBuchAus()`, `gibAusleiheZurueck()`, `verlaengereAusleihe()`; Mock-Modus mit denselben Fristen und 404/409-Meldungen wie B3 |
| `08480d4` | Detailseite: Zurückgeben und Verlängern in der Ausleihen-Tabelle (`AusleihenTabelle`, `AktionsMeldung`) |
| `9cfd5da` | Detailseite: verfügbares Buch an ein Mitglied ausleihen (`AusleihFormular`) |
| `c088383` | `/ausleihen` als Tabelle mit Filter Offen/Alle (`?anzeige=alle`) und Aktionen |
| `039afb4` | Doku in frontend/README |

Getestet im Browser gegen das echte Backend mit eigener Test-Datenbank: ausleihen, 2-mal verlängern, zurückgeben, Filter, Zurück-Button, `400`, `404`, `409` (schon ausgeliehen, schon zurückgegeben, max. Verlängerungen, Löschen mit offener Ausleihe) und Server nicht erreichbar. Derselbe Ablauf läuft im Mock-Modus. `npm run build` grün, konfliktfrei mit #13 (`git merge-tree`).

Ohne #13 läuft die Ausleihen-Tabelle bei schmalem Fenster rechts über; `layout.css` aus #13 lässt sie in der Karte scrollen.

### F2-Rest – Bücherliste vom Backend (`feature/frontend-liste-backend`, 2026-12-10)

| Commit | Inhalt |
| --- | --- |
| `99c0008` | `ladeBuecherSeite()` für die Listenantwort, Mock-Modus mit gleichem Format und gleicher Reihenfolge |
| `69caa18` | Liste sortiert und blättert im Backend; zu hohe Seite springt auf die letzte; Tabelle bleibt beim Laden stehen (Fokus) |
| `aa9a959` | Jahr 0 in der Liste anzeigen |
| `c35b785` | Doku in frontend/README |

Getestet im Browser gegen das echte Backend mit 21 Büchern (Umlaute, Jahr 0, leere Felder): blättern, sortieren, suchen, Löschen des letzten Buchs einer Seite, ungültige URL-Werte, Server nicht erreichbar. Der Mock-Modus liefert in 180 Parameter-Kombinationen dasselbe wie das Backend. Konfliktfrei mit #13 und #15.

### F6 Teil 2 – Farben, Typografie, Tabellen (`feature/frontend-design-2`, 2026-12-10)

Baut auf #13 auf und enthält per Merge auch #15 und #17, weil es deren Tabellen ändert.

| Commit | Inhalt |
| --- | --- |
| `4424062` | Alle Farben als CSS-Variablen in `:root` (keine sichtbare Änderung) |
| `6ec041f` | Kontraste nach WCAG AA: leiser Text 4,4 → 6,9, Feldränder 1,5 → 3,4, Fokusrahmen 2,2 → 5,0 (zu 1) |
| `c3e21a9` | `role="alert"` für die vier Fehlermeldungen, denen es fehlte |
| `adc3cd1` | Vier Schriftstufen statt sieben, gleiche Feldhöhen, gleich breite Ziffern in Tabellen, lange Titel brechen um |
| `3c1b749` | Nur die Tabelle scrollt; Titel, Buch oder Mitglied bleibt links stehen |
| `76a30cb` | Doku in frontend/README |

Getestet im Browser bei 375 px und 1280 px, per Tastatur und mit sehr langem Titel.

### Frontend-Tests (`feature/frontend-tests`, 2026-12-10)

Baut auf #18 auf. `npm test` in `frontend/`, 67 Tests, kein Backend nötig. Übersicht der Dateien in `frontend/README.md`. Die Tests brauchen Node ab 22.22.2 oder ab 24.15.

- Neue Entwicklungspakete: `vitest`, `@vue/test-utils`, `jsdom`. Sie landen nicht im Build.
- `npm audit` meldet 5 Hinweise (mittel), alle aus `@vue/test-utils` → `js-beautify`. Betrifft nur die Tests, nicht die ausgelieferte App.
- **Gefundener Fehler, behoben in `f034117`:** Im Mock-Modus zeigte die Liste alle Bücher als „Ausgeliehen“. Er entsteht, sobald #15 und #17 beide gemergt sind (kein Git-Konflikt). Mit echtem Backend tritt er nicht auf.
- Gegenprobe: 15 absichtlich eingebaute Fehler wurden alle von den Tests gefunden.

### Phase 0 – API-Vertrag (`docs/api-vertrag`)

`docs/API_VERTRAG.md`: Ressourcen, Endpunkte mit Statuscodes (✅ vorhanden / 🆕 mit Paket), Listenantwort `{ ergebnisse, gesamt, seite, pro_seite }`, Fehlerformat `{ fehler, felder }`, **4 offene Fragen an Sülo**. Wartet auf Sülos Review. `docs/DATENMODELL.md` (Sülos Teil von Phase 0) fehlt noch.

## 5. Entscheidungen und Fallen

- **`USE_MOCK = false`** ist der Standard ab F1. Ohne laufendes Backend zeigen alle Seiten „Serverfehler … Läuft das Backend?“ → Backend starten oder kurz `USE_MOCK = true` setzen.
- **Filter, Sortierung und Seiten der Bücherliste laufen im Backend** (ab `feature/frontend-liste-backend`). Reihenfolge per `casefold`: Umlaute stehen hinter z, „Band 10“ vor „Band 2“ – so im Vertrag (4.5) festgelegt, kein Fehler. `ladeGenres()` und `/ausleihen` brauchen weiter die Array-Antwort ohne Seitenparameter.
- **Bekannter Daten-Bug (Backend):** In `backend/api/data.py` ist „Der Zauberberg“ `verfuegbar: true`, obwohl die Ausleihe von Jonas Weber offen ist. Entschieden: `verfuegbar` wird künftig berechnet (Vertrag, Abschnitt 6). Sülo ist informiert.
- **Fehler unterscheiden:** Views prüfen den HTTP-Status (`istNichtGefunden()` aus `src/api/client.js`), nie den Meldungstext.
- **`python`** gibt es auf diesem Rechner nicht → **`py`** (Python 3.14). `backend/.venv` ist angelegt (in `.gitignore`).
- **`.claude/launch.json`** liegt untracked im Repo (Startbefehle für die Preview) – nicht committen; ggf. `.claude/` in `.gitignore` aufnehmen.
- **`gh`** ist nicht installiert → PRs über die GitHub-Weboberfläche.
- Zeilenenden: Git meldet LF→CRLF-Warnungen, harmlos.

## 6. Offene Aufgaben – Noah (Frontend)

| Aufgabe | Abhängig von | ca. Aufwand |
| --- | --- | --- |
| **F5 Ausleihen-UI:** ✅ fertig, Review durch Sülo offen (#15) | – | – |
| **F6 Design/UX:** ✅ Teil 1 (#13) und Teil 2 (#18) fertig, Review durch Sülo | – | – |
| Checkbox „Verfügbar“ aus dem Formular entfernen – ab B2 wirkungslos (Backend ignoriert sie, getestet) | Merge von B2 | 15 min |
| **Frontend-Tests:** ✅ fertig, Review durch Sülo offen (#19) | – | – |
| **Bücherliste aufs Backend umstellen:** ✅ fertig, Review durch Sülo offen (#17) | – | – |

## 7. Offene Aufgaben – Sülo (Backend)

- ✅ #6–#10 (B1–B5, inkl. `docs/DATENMODELL.md`) und #2 gemergt (2026-12-03)
- ✅ #11, #4, #5, #12 gemergt (2026-12-03)
- Re-Review und Merge von #13 (F6 Teil 1, Fokus-Fix `a7e8493` gepusht)
- Offene, nicht blockierende Anmerkungen aus Noahs Reviews: Seed-Fristen nach Vertrag (28 Tage), `geloescht` im Vertrag dokumentieren, CHECK `rueckgabe_am >= ausgeliehen_am`, `errorhandler(Exception)` für JSON-500, README: casefold/Umlaute, JSON bei 404/405, Hinweis `py`
- B6 (Auth, optional) – sichert u. a. `/api/mitglieder` (E-Mail-Adressen) ab

## 8. Workflow und Reviews

- Kein direkter Commit auf `main` oder `develop`; Branches von `develop` (Ausnahme: F2/F3 von F1, weil abhängig).
- PR nach `develop`, der **andere** Dev reviewed (1 Approval).
- `main` nur per Release-Merge aus `develop`.
- Kein GitHub-Branch-Schutz eingerichtet – Regel steht nur in `CONTRIBUTING.md`.

## 9. Nützliche Befehle

```bash
# Backend starten
cd C:\Users\noahbaumann\SWP_Projekt_S-lo_Noah\backend
.venv\Scripts\python.exe app.py      # http://localhost:5000

# Frontend starten
cd C:\Users\noahbaumann\SWP_Projekt_S-lo_Noah\frontend
npm run dev                          # http://localhost:5173

# Prüfen
npm --prefix frontend run build
py -m compileall -q backend
git log --oneline --graph --all --decorate
git merge-tree --write-tree <branch-a> <branch-b>   # Konflikt-Check ohne Merge
```

## 10. Letzte Verifikation (2026-11-26)

- `npm run build` grün auf F1, F2 und F3
- Im Browser gegen das laufende Flask-Backend getestet: Liste, Suche, Genre-Filter, Sortierung, Pagination (mit 12 Testbüchern), Detail mit Ausleihen-Status, Anlegen, Ändern, Löschen (Liste und Detail), unbekannte ID, Fehlerzustand bei gestopptem Backend
- Testdaten wieder entfernt (Backend neu gestartet)
