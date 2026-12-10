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
      verfuegbar: true,
    },
    {
      id: 2,
      titel: 'Die Verwandlung',
      autor: 'Franz Kafka',
      isbn: '978-3-16-148411-7',
      erscheinungsjahr: 1915,
      genre: 'Erzählung',
      verfuegbar: true,
    },
    {
      id: 3,
      titel: 'Die Hauptstadt',
      autor: 'Robert Menasse',
      isbn: '978-3-10-002249-4',
      erscheinungsjahr: 2017,
      genre: 'Roman',
      verfuegbar: false,
    },
  ],
  ausleihen: [
    {
      id: 1,
      buch_id: 3,
      mitglied: 'Anna Schmidt',
      ausgeliehen_am: '2026-10-12',
      rueckgabe_am: '2026-11-12',
    },
    {
      id: 2,
      buch_id: 1,
      mitglied: 'Jonas Weber',
      ausgeliehen_am: '2026-11-01',
      rueckgabe_am: '2026-12-01',
    },
  ],
  naechsteId: 4,
})

function kopie(element) {
  return element ? { ...element } : null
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
    return filtereBuecher(state.buecher, params).map(kopie)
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
      ergebnisse: treffer.slice(start, start + pro_seite).map(kopie),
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
    return kopie(buch)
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
      verfuegbar: daten.verfuegbar ?? true,
    }
    state.buecher.push(buch)
    return kopie(buch)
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
    Object.assign(buch, daten)
    return kopie(buch)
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
    state.buecher.splice(index, 1)
    return null
  }
  return request(`/buecher/${id}`, { method: 'DELETE' })
}

export async function ladeAusleihen() {
  if (USE_MOCK) return state.ausleihen.map(kopie)
  return request('/ausleihen')
}
