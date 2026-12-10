<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AktionsMeldung from '../components/AktionsMeldung.vue'
import AusleihFormular from '../components/AusleihFormular.vue'
import AusleihenTabelle from '../components/AusleihenTabelle.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { ladeAusleihen, ladeBuch, loescheBuch } from '../api/buecher'
import { istNichtGefunden } from '../api/client'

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
const ausleihenFehler = ref('')
const aktionsFehler = ref('')
const loescht = ref(false)
// Ergebnis der letzten Ausleih-Aktion: { art: 'erfolg' | 'fehler', text }.
const meldung = ref(null)
// true beim Neuladen nach einer Aktion; das Buch bleibt dabei sichtbar.
const aktualisiert = ref(false)

// Bearbeiten und Löschen nur, wenn das angezeigte Buch zur aktuellen
// Route gehört – nie für ein Buch aus einer veralteten Antwort.
const buchPasstZurRoute = computed(
  () => buch.value !== null && buch.value.id === Number(props.id),
)

// Zählt die Ladevorgänge. Nur die Antwort des neuesten Vorgangs wird
// übernommen – eine verspätete Antwort für eine vorige ID wird verworfen.
let letzteAnfrage = 0

async function ladenBuch({ still = false } = {}) {
  const anfrage = ++letzteAnfrage
  const buchId = Number(props.id)

  aktionsFehler.value = ''
  aktualisiert.value = still
  if (!still) {
    laden.value = true
    nichtGefunden.value = false
    fehler.value = ''
    ausleihenFehler.value = ''
    meldung.value = null
    buch.value = null
    ausleihen.value = []
  }

  // Beide Requests laufen parallel. Promise.allSettled wartet auf beide und
  // wirft nie – so entsteht auch dann keine unbehandelte Ablehnung, wenn die
  // Ausleihen schneller fehlschlagen, als das Buch ankommt.
  const [buchErgebnis, ausleihenErgebnis] = await Promise.allSettled([
    ladeBuch(buchId),
    ladeAusleihen({ buch_id: buchId }),
  ])
  if (anfrage !== letzteAnfrage) return
  laden.value = false
  aktualisiert.value = false

  // „Nicht gefunden“ gilt nur für einen 404 beim Buch selbst.
  if (buchErgebnis.status === 'rejected') {
    const fehlerBuch = buchErgebnis.reason
    buch.value = null
    if (istNichtGefunden(fehlerBuch)) nichtGefunden.value = true
    else fehler.value = fehlerBuch?.message || 'Buch konnte nicht geladen werden.'
    return
  }
  buch.value = buchErgebnis.value

  // Ein Fehler bei den Ausleihen blendet das Buch nicht aus, sondern wird
  // nur im Ausleihen-Bereich angezeigt.
  if (ausleihenErgebnis.status === 'rejected') {
    ausleihenFehler.value =
      ausleihenErgebnis.reason?.message || 'Ausleihen konnten nicht geladen werden.'
    return
  }
  ausleihenFehler.value = ''
  // Neueste Ausleihe zuerst; am selben Tag entscheidet die höhere ID.
  ausleihen.value = ausleihenErgebnis.value.sort(
    (a, b) => b.ausgeliehen_am.localeCompare(a.ausgeliehen_am) || b.id - a.id,
  )
}

// Nach jeder Ausleih-Aktion neu laden, auch nach einem Fehler: Bei 404/409
// war die Anzeige veraltet. Die Meldung kommt erst danach, damit der Fokus
// auf ihr landet, wenn Tabelle und Formular schon aktuell sind.
async function nachAusleihAktion(ergebnis) {
  const buchId = props.id
  meldung.value = null
  await ladenBuch({ still: true })
  if (props.id === buchId) meldung.value = ergebnis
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

watch(() => props.id, () => ladenBuch(), { immediate: true })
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

    <p v-if="aktionsFehler" class="fehler fehler--abstand" role="alert">
      {{ aktionsFehler }}
    </p>

    <div class="karte">
      <dl class="detailfelder">
        <dt>ID</dt>
        <dd>{{ buch.id }}</dd>
        <dt>ISBN</dt>
        <dd>{{ buch.isbn || '–' }}</dd>
        <dt>Genre</dt>
        <dd>{{ buch.genre || '–' }}</dd>
        <dt>Erscheinungsjahr</dt>
        <!-- ?? statt ||: das Jahr 0 ist laut Vertrag gültig und soll erscheinen -->
        <dd>{{ buch.erscheinungsjahr ?? '–' }}</dd>
        <dt>Status</dt>
        <dd><StatusBadge :verfuegbar="buch.verfuegbar" /></dd>
      </dl>
    </div>

    <AktionsMeldung :meldung="meldung" />

    <div v-if="buchPasstZurRoute && buch.verfuegbar" class="karte">
      <h2>Buch ausleihen</h2>
      <AusleihFormular
        :buch-id="buch.id"
        :gesperrt="aktualisiert"
        @erledigt="nachAusleihAktion"
      />
    </div>

    <div class="karte">
      <h2>Ausleihen</h2>
      <p v-if="ausleihenFehler" class="fehler" role="alert">
        Ausleihen konnten nicht geladen werden: {{ ausleihenFehler }}
      </p>
      <AusleihenTabelle
        v-else-if="ausleihen.length"
        :ausleihen="ausleihen"
        :gesperrt="aktualisiert"
        @erledigt="nachAusleihAktion"
      />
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
    <p class="fehler" role="alert">{{ fehler }}</p>
    <div class="formular-aktionen formular-aktionen--abstand">
      <button type="button" class="button" @click="ladenBuch()">
        Erneut versuchen
      </button>
      <RouterLink to="/buecher" class="button">Zurück zur Bücherliste</RouterLink>
    </div>
  </section>
</template>
