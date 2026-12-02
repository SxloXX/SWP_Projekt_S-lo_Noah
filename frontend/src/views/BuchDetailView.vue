<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import StatusBadge from '../components/StatusBadge.vue'
import { ladeAusleihen, ladeBuch, loescheBuch } from '../api/buecher'
import { istNichtGefunden } from '../api/client'
import {
  AUSLEIH_STATUS_TEXT,
  ausleihStatus,
  formatiereDatum,
} from '../utils/ausleihe'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true,
  },
})

const router = useRouter()

const buch = ref(null)
const ausleihen = ref([])
const laden = ref(true)
const nichtGefunden = ref(false)
const fehler = ref('')
const aktionsFehler = ref('')
const loescht = ref(false)

// Bearbeiten und Löschen nur, wenn das angezeigte Buch zur aktuellen
// Route gehört – nie für ein Buch aus einer veralteten Antwort.
const buchPasstZurRoute = computed(
  () => buch.value !== null && buch.value.id === Number(props.id),
)

// Zählt die Ladevorgänge. Nur die Antwort des neuesten Vorgangs wird
// übernommen – eine verspätete Antwort für eine vorige ID wird verworfen.
let letzteAnfrage = 0

async function ladenBuch() {
  const anfrage = ++letzteAnfrage
  const buchId = Number(props.id)

  laden.value = true
  nichtGefunden.value = false
  fehler.value = ''
  aktionsFehler.value = ''
  buch.value = null
  ausleihen.value = []

  // Beide Requests laufen parallel, werden aber getrennt ausgewertet:
  // „nicht gefunden“ gilt nur für einen 404 beim Buch selbst. Ein 404 von
  // /api/ausleihen (z. B. Route fehlt) ist ein normaler Ladefehler.
  const buchAnfrage = ladeBuch(buchId).then(
    (wert) => ({ wert }),
    (fehlerBuch) => ({ fehlerBuch }),
  )
  const ausleihenAnfrage = ladeAusleihen()

  try {
    const { wert: geladenesBuch, fehlerBuch } = await buchAnfrage
    if (fehlerBuch) {
      ausleihenAnfrage.catch(() => {}) // Ergebnis wird nicht mehr gebraucht
      if (anfrage !== letzteAnfrage) return
      if (istNichtGefunden(fehlerBuch)) {
        nichtGefunden.value = true
      } else {
        fehler.value = fehlerBuch.message || 'Buch konnte nicht geladen werden.'
      }
      return
    }
    const alleAusleihen = await ausleihenAnfrage
    if (anfrage !== letzteAnfrage) return
    buch.value = geladenesBuch
    // Historie mit derselben, beim Start erfassten ID filtern.
    // Neueste Ausleihe zuerst, jede mit berechnetem Status.
    ausleihen.value = alleAusleihen
      .filter((ausleihe) => ausleihe.buch_id === buchId)
      .sort((a, b) => b.ausgeliehen_am.localeCompare(a.ausgeliehen_am))
      .map((ausleihe) => ({ ...ausleihe, status: ausleihStatus(ausleihe) }))
  } catch (error) {
    // Nur noch Fehler beim Laden der Ausleihen landen hier.
    if (anfrage !== letzteAnfrage) return
    fehler.value = error.message || 'Ausleihen konnten nicht geladen werden.'
  } finally {
    if (anfrage === letzteAnfrage) laden.value = false
  }
}

async function loeschen() {
  if (!buchPasstZurRoute.value) return
  const { id, titel } = buch.value
  if (!window.confirm(`„${titel}“ wirklich löschen?`)) return
  loescht.value = true
  aktionsFehler.value = ''
  try {
    await loescheBuch(id)
    router.push('/buecher')
  } catch (error) {
    aktionsFehler.value = error.message || 'Buch konnte nicht gelöscht werden.'
  } finally {
    loescht.value = false
  }
}

watch(() => props.id, ladenBuch, { immediate: true })
</script>

<template>
  <section v-if="laden" class="karte">
    <p class="leer">Lade Buch …</p>
  </section>

  <section v-else-if="buch">
    <header class="seitenkopf">
      <div>
        <RouterLink to="/buecher" class="zurueck">← Zurück zur Liste</RouterLink>
        <h1>{{ buch.titel }}</h1>
        <p>von {{ buch.autor }}</p>
      </div>
      <div v-if="buchPasstZurRoute" class="aktionen">
        <RouterLink
          class="button button--primary"
          :to="`/buecher/${buch.id}/bearbeiten`"
        >
          Buch ändern
        </RouterLink>
        <button
          type="button"
          class="button button--gefahr"
          :disabled="loescht"
          @click="loeschen"
        >
          {{ loescht ? 'Löscht …' : 'Löschen' }}
        </button>
      </div>
    </header>

    <p v-if="aktionsFehler" class="fehler fehler--abstand">{{ aktionsFehler }}</p>

    <div class="karte">
      <dl class="detailfelder">
        <dt>ID</dt>
        <dd>{{ buch.id }}</dd>
        <dt>ISBN</dt>
        <dd>{{ buch.isbn || '–' }}</dd>
        <dt>Genre</dt>
        <dd>{{ buch.genre || '–' }}</dd>
        <dt>Erscheinungsjahr</dt>
        <dd>{{ buch.erscheinungsjahr || '–' }}</dd>
        <dt>Status</dt>
        <dd><StatusBadge :verfuegbar="buch.verfuegbar" /></dd>
      </dl>
    </div>

    <div class="karte">
      <h2>Ausleihen</h2>
      <table v-if="ausleihen.length">
        <thead>
          <tr>
            <th>Mitglied</th>
            <th>Ausgeliehen am</th>
            <th>Rückgabe bis</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="ausleihe in ausleihen" :key="ausleihe.id">
            <td>{{ ausleihe.mitglied }}</td>
            <td>{{ formatiereDatum(ausleihe.ausgeliehen_am) }}</td>
            <td>{{ formatiereDatum(ausleihe.rueckgabe_am) }}</td>
            <td>
              <span class="status" :class="`status--${ausleihe.status}`">
                {{ AUSLEIH_STATUS_TEXT[ausleihe.status] }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="leer">Dieses Buch wurde noch nicht ausgeliehen.</p>
    </div>
  </section>

  <section v-else-if="nichtGefunden" class="karte">
    <h1>Buch nicht gefunden</h1>
    <p>Ein Buch mit der ID {{ id }} gibt es nicht (mehr).</p>
    <RouterLink to="/buecher">Zurück zur Bücherliste</RouterLink>
  </section>

  <section v-else class="karte">
    <h1>Buch konnte nicht geladen werden</h1>
    <p class="fehler">{{ fehler }}</p>
    <div class="formular-aktionen formular-aktionen--abstand">
      <button type="button" class="button" @click="ladenBuch">
        Erneut versuchen
      </button>
      <RouterLink to="/buecher" class="button">Zurück zur Bücherliste</RouterLink>
    </div>
  </section>
</template>
