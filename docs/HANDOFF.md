# Agent-Übergabe – Bücherei-Portal

Stand: 2026-12-02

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
| `feature/frontend-api-binding` | `develop` | `e352575` | **F1 fertig, Review-Fixes drin** | [#1](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/1) → `develop` |
| `feature/frontend-buch-liste` | F1 | `1ac97f6` | **F2 fertig, Review-Fixes drin** | [#4](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/4) Draft → F1 |
| `feature/frontend-buch-detail` | F1 | `93e60eb` | **F3 fertig, Review-Fixes drin** | [#5](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/5) Draft → F1 |
| `docs/api-vertrag` | `develop` | `4ed0505` | **API-Vertrag, Review eingearbeitet** | [#2](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/2) → `develop` |
| `docs/handoff` | `develop` | dieses Dokument | Handoff + Fortschritt | [#3](https://github.com/SxloXX/SWP_Projekt_S-lo_Noah/pull/3) → `develop` |

- F2 und F3 bauen auf F1 auf. **Merge-Reihenfolge:** F1 → dann F2 und F3. Vertrag und Handoff unabhängig.
- Seit dem Review werden Branches per **Merge** aktualisiert, nicht per Rebase (kein Force-Push, Review-Kommentare bleiben an ihren Zeilen): `develop` ist in F1 gemergt, F1 in F2 und F3.
- Geprüft mit `git merge-tree`: F2+F3 und die Docs-Branches mergen konfliktfrei. F3 setzt seine CSS-Ergänzungen bewusst in die Mitte von `style.css`, F2 hängt ans Ende an.
- Alle Branches sind gepusht. PRs #1–#5 am 2026-12-02 geöffnet (GitHub-Weboberfläche, `gh` fehlt), Reviewer überall SxloXX (Sülo). Noahs GitHub-Account: `noahbaumi08-boop`.
- #4 und #5 sind Drafts gegen den F1-Branch: Nach dem Merge von #1 die Basis auf `develop` umstellen und „Ready for review“ setzen.

### Review-Stand (2026-12-02)

Sülo hat alle PRs mit seinem Agenten reviewt. Alle Punkte sind umgesetzt und gepusht; die Threads löst Sülo selbst auf.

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

### Phase 0 – API-Vertrag (`docs/api-vertrag`)

`docs/API_VERTRAG.md`: Ressourcen, Endpunkte mit Statuscodes (✅ vorhanden / 🆕 mit Paket), Listenantwort `{ ergebnisse, gesamt, seite, pro_seite }`, Fehlerformat `{ fehler, felder }`, **4 offene Fragen an Sülo**. Wartet auf Sülos Review. `docs/DATENMODELL.md` (Sülos Teil von Phase 0) fehlt noch.

## 5. Entscheidungen und Fallen

- **`USE_MOCK = false`** ist der Standard ab F1. Ohne laufendes Backend zeigen alle Seiten „Serverfehler … Läuft das Backend?“ → Backend starten oder kurz `USE_MOCK = true` setzen.
- **Filter/Pagination laufen bis B4 im Frontend.** F2 schickt aktuell **nur `suchbegriff` und `genre`** an Flask (und filtert zusätzlich selbst). `sortierung`, `richtung` und `seite` stehen nur in der Browser-URL und werden lokal ausgewertet. Nach B4 die Fallbacks in `buecher.js` und `BuecherListeView.vue` entfernen und auf die Listenantwort umstellen (Übergangsregel: `docs/API_VERTRAG.md`, Abschnitt 4).
- **Bekannter Daten-Bug (Backend):** In `backend/api/data.py` ist „Der Zauberberg“ `verfuegbar: true`, obwohl die Ausleihe von Jonas Weber offen ist. Entschieden: `verfuegbar` wird künftig berechnet (Vertrag, Abschnitt 6). Sülo ist informiert.
- **Fehler unterscheiden:** Views prüfen den HTTP-Status (`istNichtGefunden()` aus `src/api/client.js`), nie den Meldungstext.
- **`python`** gibt es auf diesem Rechner nicht → **`py`** (Python 3.14). `backend/.venv` ist angelegt (in `.gitignore`).
- **`.claude/launch.json`** liegt untracked im Repo (Startbefehle für die Preview) – nicht committen; ggf. `.claude/` in `.gitignore` aufnehmen.
- **`gh`** ist nicht installiert → PRs über die GitHub-Weboberfläche.
- Zeilenenden: Git meldet LF→CRLF-Warnungen, harmlos.

## 6. Offene Aufgaben – Noah (Frontend)

| Aufgabe | Abhängig von | ca. Aufwand |
| --- | --- | --- |
| Sülo um erneutes Review von #1–#5 bitten (Fixes sind gepusht) | – | 5 min |
| Nach Merge von #1: #4/#5 auf `develop` umstellen und aus Draft holen | Sülos Review | 10 min |
| **F4 Formulare:** Validierung pro Feld (ISBN, Jahr), Backend-`felder`-Fehler am Feld anzeigen | Vertrag (Fehlerformat) | 45–60 min |
| **F5 Ausleihen-UI:** ausleihen, zurückgeben, verlängern | Sülos B3 | 3 h |
| **F6 Design/UX:** Tabelle responsive (läuft bei schmalem Fenster über), Barrierefreiheit | – | 2–4 h |
| Checkbox „Verfügbar“ aus dem Formular entfernen | Sülos B2 (berechnetes `verfuegbar`) | 15 min |
| Nach B4: Listenantwort statt Frontend-Filter, Sortierung vom Backend übernehmen | Sülos B4 | 30–45 min |

## 7. Offene Aufgaben – Sülo (Backend)

- Laut Sülo sind **B1–B5 bei ihm lokal committed, aber noch nicht gepusht** → pushen und PRs nach `develop` öffnen, damit Noah reviewen und darauf aufbauen kann
- Phase 0: `docs/DATENMODELL.md` (inkl. eindeutigem Teilindex „eine offene Ausleihe pro Buch“)
- Erneutes Review der gefixten PRs #1–#5
- B6 (Auth, optional)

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
