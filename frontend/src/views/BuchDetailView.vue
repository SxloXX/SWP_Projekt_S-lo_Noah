<script setup>
import { ref, watch } from 'vue'
import StatusBadge from '../components/StatusBadge.vue'
import { ladeAusleihen, ladeBuch } from '../api/buecher'
import { istNichtGefunden } from '../api/client'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true,
  },
})

const buch = ref(null)
const ausleihen = ref([])
const laden = ref(true)
const nichtGefunden = ref(false)
const fehler = ref('')

// Zählt die Ladevorgänge. Nur die Antwort des neuesten Vorgangs wird
// übernommen – eine verspätete Antwort für eine vorige ID wird verworfen.
let letzteAnfrage = 0

async function ladenBuch() {
  const anfrage = ++letzteAnfrage
  const buchId = Number(props.id)

  laden.value = true
  nichtGefunden.value = false
  fehler.value = ''
  buch.value = null
  ausleihen.value = []

  try {
    const [geladenesBuch, alleAusleihen] = await Promise.all([
      ladeBuch(buchId),
      ladeAusleihen(),
    ])
    if (anfrage !== letzteAnfrage) return
    buch.value = geladenesBuch
    ausleihen.value = alleAusleihen.filter(
      (ausleihe) => ausleihe.buch_id === buchId,
    )
  } catch (error) {
    if (anfrage !== letzteAnfrage) return
    if (istNichtGefunden(error)) {
      nichtGefunden.value = true
    } else {
      fehler.value = error.message || 'Buch konnte nicht geladen werden.'
    }
  } finally {
    if (anfrage === letzteAnfrage) laden.value = false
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
      <RouterLink
        class="button button--primary"
        :to="`/buecher/${buch.id}/bearbeiten`"
      >
        Buch ändern
      </RouterLink>
    </header>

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
      <ul v-if="ausleihen.length" class="liste">
        <li v-for="ausleihe in ausleihen" :key="ausleihe.id">
          <strong>{{ ausleihe.mitglied }}</strong>
          · ausgeliehen am {{ ausleihe.ausgeliehen_am }}
          · Rückgabe am {{ ausleihe.rueckgabe_am }}
        </li>
      </ul>
      <p v-else class="leer">Dieses Buch ist aktuell nicht ausgeliehen.</p>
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
    <div class="formular-aktionen">
      <button type="button" class="button" @click="ladenBuch">
        Erneut versuchen
      </button>
      <RouterLink to="/buecher" class="button">Zurück zur Bücherliste</RouterLink>
    </div>
  </section>
</template>
