<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import StatusBadge from '../components/StatusBadge.vue'
import { ladeBuecher, ladeGenres, loescheBuch } from '../api/buecher'

const route = useRoute()
const router = useRouter()

const buecher = ref([])
const genres = ref([])
const laden = ref(true)
// fehler = Laden der Liste ist fehlgeschlagen (Tabelle wird ausgeblendet).
// aktionsFehler = eine Aktion wie Löschen ist fehlgeschlagen (Tabelle bleibt).
const fehler = ref('')
const aktionsFehler = ref('')

// Ein Query-Parameter kann laut Vue Router ein String, ein Array (bei
// doppelten Werten wie ?suchbegriff=a&suchbegriff=b) oder null sein
// (Parameter ohne Wert, z. B. ?suchbegriff).
// Festgelegt (API-Vertrag, Abschnitt 4): Bei doppelten Werten gilt immer
// der erste – auch wenn er leer ist. ?suchbegriff&suchbegriff=Mann heißt
// also „keine Suche“, genau wie im Backend (B4). Die URL wird bereinigt.
function queryText(wert) {
  const erster = Array.isArray(wert) ? wert[0] : wert
  return typeof erster === 'string' ? erster.trim() : ''
}

// Filter leben in der URL (?suchbegriff=&genre=), damit Links und der
// Zurück-Button den Zustand der Liste behalten.
const suchbegriff = computed(() => queryText(route.query.suchbegriff))
const genre = computed(() => queryText(route.query.genre))
const suchEingabe = ref(suchbegriff.value)
const filterAktiv = computed(() => Boolean(suchbegriff.value || genre.value))

// Sortierung ebenfalls in der URL (?sortierung=titel&richtung=ab).
const SPALTEN = [
  { feld: 'id', titel: 'ID' },
  { feld: 'titel', titel: 'Titel' },
  { feld: 'autor', titel: 'Autor:in' },
  { feld: 'genre', titel: 'Genre' },
  { feld: 'erscheinungsjahr', titel: 'Jahr' },
]
const sortierung = computed(() => {
  const feld = queryText(route.query.sortierung)
  return SPALTEN.some((spalte) => spalte.feld === feld) ? feld : 'id'
})
const richtung = computed(() =>
  queryText(route.query.richtung) === 'ab' ? 'ab' : 'auf',
)

const istLeer = (wert) => wert === null || wert === undefined || wert === ''

function vergleiche(a, b, faktor) {
  // Leere Werte landen unabhängig von der Richtung immer am Ende.
  if (istLeer(a) || istLeer(b)) return istLeer(a) - istLeer(b)
  if (typeof a === 'number' && typeof b === 'number') return (a - b) * faktor
  return String(a).localeCompare(String(b), 'de', { numeric: true }) * faktor
}

const sortierteBuecher = computed(() => {
  const faktor = richtung.value === 'ab' ? -1 : 1
  const feld = sortierung.value
  return [...buecher.value].sort((a, b) => vergleiche(a[feld], b[feld], faktor))
})

// Pagination vorerst im Frontend. Sobald das Backend (B4) das Format
// { ergebnisse, gesamt, seite } liefert, kommt die Seite von dort.
const PRO_SEITE = 10
const seitenAnzahl = computed(() =>
  Math.max(1, Math.ceil(sortierteBuecher.value.length / PRO_SEITE)),
)
const seite = computed(() => {
  const wert = Number.parseInt(queryText(route.query.seite), 10)
  if (!Number.isFinite(wert) || wert < 1) return 1
  return Math.min(wert, seitenAnzahl.value)
})
const sichtbareBuecher = computed(() => {
  const start = (seite.value - 1) * PRO_SEITE
  return sortierteBuecher.value.slice(start, start + PRO_SEITE)
})
const bereich = computed(() => {
  const gesamt = sortierteBuecher.value.length
  const von = gesamt ? (seite.value - 1) * PRO_SEITE + 1 : 0
  return { von, bis: Math.min(seite.value * PRO_SEITE, gesamt), gesamt }
})

function geheZuSeite(nummer) {
  setzeQuery({ seite: nummer > 1 ? String(nummer) : '' })
}

function sortiereNach(feld) {
  const neueRichtung =
    sortierung.value === feld && richtung.value === 'auf' ? 'ab' : 'auf'
  setzeQuery({
    sortierung: feld === 'id' && neueRichtung === 'auf' ? '' : feld,
    richtung: neueRichtung === 'ab' ? 'ab' : '',
  })
}

function ariaSort(feld) {
  if (sortierung.value !== feld) return 'none'
  return richtung.value === 'ab' ? 'descending' : 'ascending'
}

function setzeQuery(aenderungen) {
  // Neue Suche, neuer Filter oder neue Sortierung starten wieder auf Seite 1.
  const query = { ...route.query, seite: '', ...aenderungen }
  for (const [schluessel, wert] of Object.entries(query)) {
    if (wert === '' || wert === null || wert === undefined) delete query[schluessel]
  }
  router.replace({ query })
}

let suchTimer
watch(suchEingabe, (wert) => {
  clearTimeout(suchTimer)
  suchTimer = setTimeout(() => setzeQuery({ suchbegriff: wert.trim() }), 300)
})

// Falls die URL von außen geändert wird (z. B. Zurück-Button).
watch(suchbegriff, (wert) => {
  if (wert !== suchEingabe.value.trim()) suchEingabe.value = wert
})

function filterZuruecksetzen() {
  clearTimeout(suchTimer)
  suchEingabe.value = ''
  setzeQuery({ suchbegriff: '', genre: '' })
}

// Zählt die Ladevorgänge. Nur die Antwort der neuesten Abfrage wird
// übernommen – eine langsame ältere Suche überschreibt die Liste nicht mehr.
let letzteAnfrage = 0

async function ladenBuecher() {
  const anfrage = ++letzteAnfrage
  laden.value = true
  fehler.value = ''
  try {
    const ergebnis = await ladeBuecher({
      suchbegriff: suchbegriff.value,
      genre: genre.value,
    })
    if (anfrage !== letzteAnfrage) return
    buecher.value = ergebnis
  } catch (error) {
    if (anfrage !== letzteAnfrage) return
    fehler.value = error.message || 'Bücher konnten nicht geladen werden.'
  } finally {
    if (anfrage === letzteAnfrage) laden.value = false
  }
}

// Doppelte Parameter aus geteilten Links auf den ersten Wert reduzieren.
watch(
  () => route.query,
  (query) => {
    if (!Object.values(query).some(Array.isArray)) return
    const bereinigt = {}
    for (const [schluessel, wert] of Object.entries(query)) {
      const text = queryText(wert)
      if (text) bereinigt[schluessel] = text
    }
    router.replace({ query: bereinigt })
  },
  { immediate: true },
)

async function ladenGenres() {
  try {
    genres.value = await ladeGenres()
  } catch {
    // Ohne Genre-Liste bleibt nur der Filter leer; der Fehler erscheint
    // bereits über ladenBuecher.
  }
}

async function loeschen(buch) {
  if (!window.confirm(`„${buch.titel}“ wirklich löschen?`)) return
  aktionsFehler.value = ''
  try {
    await loescheBuch(buch.id)
  } catch (error) {
    // Eigener Fehlerzustand: Die Liste bleibt sichtbar, z. B. bei 409
    // („Buch hat eine aktive Ausleihe“).
    aktionsFehler.value = error.message || 'Buch konnte nicht gelöscht werden.'
    return
  }
  await Promise.all([ladenBuecher(), ladenGenres()])
}

watch([suchbegriff, genre], ladenBuecher)

onMounted(() => {
  ladenBuecher()
  ladenGenres()
})
</script>

<template>
  <section>
    <header class="seitenkopf">
      <div>
        <h1>Bücher</h1>
        <p>Alle Bestände der Bücherei im Überblick.</p>
      </div>
      <RouterLink class="button button--primary" to="/buecher/neu">
        + Neues Buch
      </RouterLink>
    </header>

    <div class="karte">
      <form class="werkzeugleiste" role="search" @submit.prevent>
        <label class="werkzeugleiste__suche">
          <span class="sr-only">Suche nach Titel oder Autor:in</span>
          <input
            v-model="suchEingabe"
            type="search"
            placeholder="Titel oder Autor:in suchen …"
          />
        </label>
        <label>
          <span class="sr-only">Genre</span>
          <select
            :value="genre"
            @change="setzeQuery({ genre: $event.target.value })"
          >
            <option value="">Alle Genres</option>
            <option v-for="eintrag in genres" :key="eintrag" :value="eintrag">
              {{ eintrag }}
            </option>
          </select>
        </label>
        <button
          v-if="filterAktiv"
          type="button"
          class="button"
          @click="filterZuruecksetzen"
        >
          Filter zurücksetzen
        </button>
      </form>

      <p v-if="laden" class="leer">Lade Bücher …</p>
      <p v-if="fehler" class="fehler">{{ fehler }}</p>
      <p v-if="aktionsFehler" class="fehler fehler--abstand" role="alert">
        {{ aktionsFehler }}
      </p>

      <table v-if="!laden && !fehler && buecher.length">
        <thead>
          <tr>
            <th
              v-for="spalte in SPALTEN"
              :key="spalte.feld"
              :aria-sort="ariaSort(spalte.feld)"
            >
              <button
                type="button"
                class="sortierknopf"
                :class="{ 'sortierknopf--aktiv': sortierung === spalte.feld }"
                @click="sortiereNach(spalte.feld)"
              >
                {{ spalte.titel }}
                <span aria-hidden="true">
                  {{
                    sortierung === spalte.feld
                      ? richtung === 'ab'
                        ? '↓'
                        : '↑'
                      : '↕'
                  }}
                </span>
              </button>
            </th>
            <th>Status</th>
            <th>Aktionen</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="buch in sichtbareBuecher" :key="buch.id">
            <td>{{ buch.id }}</td>
            <td>
              <RouterLink :to="`/buecher/${buch.id}`">{{ buch.titel }}</RouterLink>
            </td>
            <td>{{ buch.autor }}</td>
            <td>{{ buch.genre || '–' }}</td>
            <td>{{ buch.erscheinungsjahr || '–' }}</td>
            <td><StatusBadge :verfuegbar="buch.verfuegbar" /></td>
            <td>
              <div class="aktionen">
                <RouterLink :to="`/buecher/${buch.id}`">Details</RouterLink>
                <RouterLink :to="`/buecher/${buch.id}/bearbeiten`">Ändern</RouterLink>
                <button
                  type="button"
                  class="button button--gefahr"
                  @click="loeschen(buch)"
                >
                  Löschen
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>

      <nav
        v-if="!laden && !fehler && buecher.length"
        class="seitennavigation"
        aria-label="Seiten der Bücherliste"
      >
        <span class="leer">
          {{ bereich.von }}–{{ bereich.bis }} von {{ bereich.gesamt }} Büchern
        </span>
        <div v-if="seitenAnzahl > 1" class="seitennavigation__knoepfe">
          <button
            type="button"
            class="button"
            :disabled="seite === 1"
            @click="geheZuSeite(seite - 1)"
          >
            ← Zurück
          </button>
          <span>Seite {{ seite }} von {{ seitenAnzahl }}</span>
          <button
            type="button"
            class="button"
            :disabled="seite === seitenAnzahl"
            @click="geheZuSeite(seite + 1)"
          >
            Weiter →
          </button>
        </div>
      </nav>
      <p v-if="!laden && !fehler && buecher.length === 0" class="leer">
        {{
          filterAktiv
            ? 'Keine Bücher passen zu Suche und Filter.'
            : 'Keine Bücher vorhanden.'
        }}
      </p>
    </div>
  </section>
</template>
