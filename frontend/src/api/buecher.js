/**
 * Datenzugriff für das Bücherei-Portal.
 *
 * Es gibt zwei Betriebsarten:
 * - USE_MOCK = true: lokale Mock-Daten (zum Arbeiten ohne laufendes Backend)
 * - USE_MOCK = false: HTTP-Calls gegen die Flask-API über src/api/client.js
 *
 * Alle Views greifen nur über die async-Funktionen (ladeBuecher, ladeBuch, ...)
 * auf Daten zu und funktionieren deshalb in beiden Betriebsarten.
 */
import { reactive } from 'vue'
import {
  LEIHFRIST_TAGE,
  MAX_VERLAENGERUNGEN,
  VERLAENGERUNG_TAGE,
  heuteIso,
  istOffen,
  plusTage,
} from '../utils/ausleihe'
import { ApiFehler, request } from './client'

export const USE_MOCK = false

const state = reactive({
  buecher: [
    {
      id: 1,
      titel: 'Der Zauberberg',
      autor: 'Thomas Mann',
      isbn: '978-3-16-148410-0',
      erscheinungsjahr: 1924,
      genre: 'Roman',
    },
    {
      id: 2,
      titel: 'Die Verwandlung',
      autor: 'Franz Kafka',
      isbn: '978-3-16-148411-7',
      erscheinungsjahr: 1915,
      genre: 'Erzählung',
    },
    {
      id: 3,
      titel: 'Die Hauptstadt',
      autor: 'Robert Menasse',
      isbn: '978-3-10-002249-4',
      erscheinungsjahr: 2017,
      genre: 'Roman',
    },
  ],
  ausleihen: [
    {
      id: 1,
      buch_id: 3,
      mitglied: 'Anna Schmidt',
      mitglied_id: 1,
      ausgeliehen_am: '2026-10-12',
      rueckgabe_am: '2026-11-12',
      zurueckgegeben_am: null,
      verlaengerungen: 0,
    },
    {
      id: 2,
      buch_id: 1,
      mitglied: 'Jonas Weber',
      mitglied_id: 2,
      ausgeliehen_am: '2026-11-01',
      rueckgabe_am: '2026-12-01',
      zurueckgegeben_am: null,
      verlaengerungen: 0,
    },
  ],
  mitglieder: [
    { id: 1, name: 'Anna Schmidt', email: 'anna@example.org' },
    { id: 2, name: 'Jonas Weber', email: 'jonas@example.org' },
  ],
  naechsteId: 4,
  naechsteAusleiheId: 3,
})

function kopie(element) {
  return element ? { ...element } : null
}

// Nur für den Mock-Modus: `verfuegbar` wird wie im Backend aus den offenen
// Ausleihen berechnet und nie gespeichert (API-Vertrag, Entscheidung 1).
function hatOffeneAusleihe(buchId) {
  return state.ausleihen.some(
    (ausleihe) => ausleihe.buch_id === buchId && istOffen(ausleihe),
  )
}

function buchAntwort(buch) {
  return { ...buch, verfuegbar: !hatOffeneAusleihe(buch.id) }
}

// Nur für den Mock-Modus: offene Ausleihe suchen, sonst dieselben Fehler
// wie das Backend (404 unbekannt, 409 schon zurückgegeben).
function findeOffeneAusleihe(id) {
  const ausleihe = state.ausleihen.find((eintrag) => eintrag.id === Number(id))
  if (!ausleihe) throw new ApiFehler('Ausleihe nicht gefunden', 404)
  if (!istOffen(ausleihe)) {
    throw new ApiFehler('Buch wurde bereits zurückgegeben', 409)
  }
  return ausleihe
}

// Nur für den Mock-Modus: so nah wie möglich an Pythons casefold() im
// Backend (API-Vertrag 4.5) – Kleinschreibung und ß → ss, damit z. B.
// „STRASSE“ auch „Straße“ findet.
function vereinheitlichen(text) {
  return String(text).toLocaleLowerCase('de').replace(/ß/g, 'ss')
}

function suchbegriffPasst(buch, suchbegriff) {
  if (!suchbegriff) return true
  // String(): robust, falls doch ein Nicht-String ankommt.
  const begriff = vereinheitlichen(String(suchbegriff).trim())
  return (
    vereinheitlichen(buch.titel).includes(begriff) ||
    vereinheitlichen(buch.autor).includes(begriff)
  )
}

function filtereBuecher(buecher, params) {
  return buecher
    .filter((buch) => suchbegriffPasst(buch, params.suchbegriff))
    .filter((buch) => !params.genre || buch.genre === params.genre)
}

// Nur für den Mock-Modus: Sortierschlüssel wie im Backend (API-Vertrag 4.5).
// Texte werden nach Zeichenwert verglichen, Umlaute stehen also hinter z.
function sortierwert(buch, feld) {
  const wert = buch[feld]
  if (wert === null || wert === undefined || wert === '') return null
  return typeof wert === 'string' ? vereinheitlichen(wert) : wert
}

function sortiereBuecher(buecher, feld, richtung) {
  const faktor = richtung === 'ab' ? -1 : 1
  return [...buecher].sort((a, b) => {
    const x = sortierwert(a, feld)
    const y = sortierwert(b, feld)
    // Leere Werte stehen in beiden Richtungen am Ende, bei Gleichstand
    // entscheidet die ID aufsteigend.
    if (x === null || y === null) return (x === null) - (y === null) || a.id - b.id
    if (x === y) return a.id - b.id
    return x < y ? -faktor : faktor
  })
}

// ---------------------------------------------------------------------------
// Schnittstelle für die Views: async, mit Mock-Fallback
// ---------------------------------------------------------------------------

/** Alle Bücher als Array, optional nach suchbegriff/genre gefiltert. */
export async function ladeBuecher(params = {}) {
  if (USE_MOCK) {
    return filtereBuecher(state.buecher, params).map(buchAntwort)
  }

  const abfrage = new URLSearchParams()
  if (params.suchbegriff) abfrage.set('suchbegriff', params.suchbegriff)
  if (params.genre) abfrage.set('genre', params.genre)
  const query = abfrage.toString()
  // Seit B4 filtert das Backend selbst (casefold, siehe API-Vertrag 4.5).
  // Sein Ergebnis wird unverändert übernommen – ein zweiter Filter hier
  // würde Treffer wie „STRASSE“ → „Straße“ wieder entfernen.
  return request(`/buecher${query ? `?${query}` : ''}`)
}

/**
 * Eine Seite der Bücherliste. Filtern, Sortieren und Seiten übernimmt das
 * Backend (API-Vertrag, Abschnitt 4).
 * Ergebnis: { ergebnisse, gesamt, seite, pro_seite }, `gesamt` zählt alle
 * Treffer. Liegt die Seite hinter der letzten, ist `ergebnisse` leer.
 */
export async function ladeBuecherSeite({
  suchbegriff = '',
  genre = '',
  sortierung = 'id',
  richtung = 'auf',
  seite = 1,
  pro_seite = 10,
} = {}) {
  if (USE_MOCK) {
    const treffer = sortiereBuecher(
      filtereBuecher(state.buecher, { suchbegriff, genre }),
      sortierung,
      richtung,
    )
    const start = (seite - 1) * pro_seite
    return {
      ergebnisse: treffer.slice(start, start + pro_seite).map(buchAntwort),
      gesamt: treffer.length,
      seite,
      pro_seite,
    }
  }

  const abfrage = new URLSearchParams({ sortierung, richtung, seite, pro_seite })
  if (suchbegriff) abfrage.set('suchbegriff', suchbegriff)
  if (genre) abfrage.set('genre', genre)
  return request(`/buecher?${abfrage}`)
}

/** Alle vorkommenden Genres, alphabetisch – für den Genre-Filter. */
export async function ladeGenres() {
  const buecher = await ladeBuecher()
  const genres = new Set(buecher.map((buch) => buch.genre).filter(Boolean))
  return [...genres].sort((a, b) => a.localeCompare(b, 'de'))
}

export async function ladeBuch(id) {
  if (USE_MOCK) {
    const buch = state.buecher.find((eintrag) => eintrag.id === Number(id))
    if (!buch) throw new ApiFehler('Buch nicht gefunden', 404)
    return buchAntwort(buch)
  }
  return request(`/buecher/${id}`)
}

export async function legeBuchAn(daten) {
  if (USE_MOCK) {
    const buch = {
      id: state.naechsteId++,
      titel: daten.titel,
      autor: daten.autor,
      isbn: daten.isbn ?? '',
      erscheinungsjahr: daten.erscheinungsjahr ?? null,
      genre: daten.genre ?? '',
    }
    state.buecher.push(buch)
    return buchAntwort(buch)
  }
  return request('/buecher', {
    method: 'POST',
    body: JSON.stringify(daten),
  })
}

export async function aendereBuch(id, daten) {
  if (USE_MOCK) {
    const buch = state.buecher.find((eintrag) => eintrag.id === Number(id))
    if (!buch) throw new ApiFehler('Buch nicht gefunden', 404)
    const { verfuegbar, ...aenderungen } = daten
    Object.assign(buch, aenderungen)
    return buchAntwort(buch)
  }
  return request(`/buecher/${id}`, {
    method: 'PUT',
    body: JSON.stringify(daten),
  })
}

export async function loescheBuch(id) {
  if (USE_MOCK) {
    const index = state.buecher.findIndex((eintrag) => eintrag.id === Number(id))
    if (index === -1) throw new ApiFehler('Buch nicht gefunden', 404)
    if (hatOffeneAusleihe(Number(id))) {
      throw new ApiFehler('Buch hat eine aktive Ausleihe', 409)
    }
    state.buecher.splice(index, 1)
    return null
  }
  return request(`/buecher/${id}`, { method: 'DELETE' })
}

/**
 * Ausleihen laden, optional gefiltert (API-Vertrag, Abschnitt 3):
 * - buch_id: nur Ausleihen dieses Buchs
 * - aktiv: true = nur offene, false = nur zurückgegebene, weggelassen = alle
 */
export async function ladeAusleihen({ buch_id, aktiv } = {}) {
  if (USE_MOCK) {
    return state.ausleihen
      .filter((ausleihe) => buch_id === undefined || ausleihe.buch_id === Number(buch_id))
      .filter((ausleihe) => aktiv === undefined || istOffen(ausleihe) === aktiv)
      .map(kopie)
  }

  const abfrage = new URLSearchParams()
  if (buch_id !== undefined) abfrage.set('buch_id', buch_id)
  if (aktiv !== undefined) abfrage.set('aktiv', aktiv)
  const query = abfrage.toString()
  return request(`/ausleihen${query ? `?${query}` : ''}`)
}

/** Alle Mitglieder { id, name, email } – für die Auswahl beim Ausleihen. */
export async function ladeMitglieder() {
  if (USE_MOCK) return state.mitglieder.map(kopie)
  return request('/mitglieder')
}

/**
 * Buch an ein Mitglied ausleihen: daten = { buch_id, mitglied_id }.
 * 409, wenn das Buch schon eine offene Ausleihe hat.
 */
export async function leiheBuchAus(daten) {
  if (USE_MOCK) {
    const buch = state.buecher.find((eintrag) => eintrag.id === daten.buch_id)
    if (!buch) throw new ApiFehler('Buch nicht gefunden', 404)
    const mitglied = state.mitglieder.find((eintrag) => eintrag.id === daten.mitglied_id)
    if (!mitglied) throw new ApiFehler('Mitglied nicht gefunden', 404)
    if (hatOffeneAusleihe(buch.id)) {
      throw new ApiFehler('Buch ist bereits ausgeliehen', 409)
    }
    const heute = heuteIso()
    const ausleihe = {
      id: state.naechsteAusleiheId++,
      buch_id: buch.id,
      mitglied: mitglied.name,
      mitglied_id: mitglied.id,
      ausgeliehen_am: heute,
      rueckgabe_am: plusTage(heute, LEIHFRIST_TAGE),
      zurueckgegeben_am: null,
      verlaengerungen: 0,
    }
    state.ausleihen.push(ausleihe)
    return kopie(ausleihe)
  }
  return request('/ausleihen', {
    method: 'POST',
    body: JSON.stringify(daten),
  })
}

/** Ausleihe zurückgeben. 409, wenn sie schon zurückgegeben ist. */
export async function gibAusleiheZurueck(id) {
  if (USE_MOCK) {
    const ausleihe = findeOffeneAusleihe(id)
    ausleihe.zurueckgegeben_am = heuteIso()
    return kopie(ausleihe)
  }
  return request(`/ausleihen/${id}/rueckgabe`, { method: 'PUT' })
}

/** Ausleihe verlängern. 409, wenn zurückgegeben oder schon 2-mal verlängert. */
export async function verlaengereAusleihe(id) {
  if (USE_MOCK) {
    const ausleihe = findeOffeneAusleihe(id)
    if (ausleihe.verlaengerungen >= MAX_VERLAENGERUNGEN) {
      throw new ApiFehler('Maximale Anzahl an Verlängerungen erreicht', 409)
    }
    ausleihe.verlaengerungen += 1
    ausleihe.rueckgabe_am = plusTage(ausleihe.rueckgabe_am, VERLAENGERUNG_TAGE)
    return kopie(ausleihe)
  }
  return request(`/ausleihen/${id}/verlaengerung`, { method: 'PUT' })
}
