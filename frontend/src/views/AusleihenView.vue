<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AktionsMeldung from '../components/AktionsMeldung.vue'
import AusleihenTabelle from '../components/AusleihenTabelle.vue'
import { ladeAusleihen, ladeBuecher } from '../api/buecher'
import { istOffen } from '../utils/ausleihe'

const route = useRoute()
const router = useRouter()

const FILTER = [
  { wert: 'offen', text: 'Offen' },
  { wert: 'alle', text: 'Alle' },
]

// Der Filter steht wie bei der Bücherliste in der URL (?anzeige=alle), damit
// Links und der Zurück-Button funktionieren. Alles andere bedeutet „offen“.
const anzeige = computed(() => {
  const wert = [route.query.anzeige].flat()[0]
  return wert === 'alle' ? 'alle' : 'offen'
})

const ausleihen = ref([])
const buecher = ref(new Map())
const geladen = ref(false)
const laden = ref(false)
const fehler = ref('')
// Ergebnis der letzten Aktion: { art: 'erfolg' | 'fehler', text }.
const meldung = ref(null)

// Offene Ausleihen zuerst, die am längsten fällige oben. Danach die
// zurückgegebenen, die neueste Rückgabe oben.
function vergleiche(a, b) {
  if (istOffen(a) !== istOffen(b)) return istOffen(a) ? -1 : 1
  const unterschied = istOffen(a)
    ? a.rueckgabe_am.localeCompare(b.rueckgabe_am)
    : b.zurueckgegeben_am.localeCompare(a.zurueckgegeben_am)
  return unterschied || b.id - a.id
}

// Nur die Antwort der neuesten Anfrage zählt, falls schnell umgeschaltet wird.
let letzteAnfrage = 0

async function ladenAusleihen() {
  const anfrage = ++letzteAnfrage
  laden.value = true
  fehler.value = ''
  try {
    const [geladeneAusleihen, geladeneBuecher] = await Promise.all([
      ladeAusleihen(anzeige.value === 'offen' ? { aktiv: true } : {}),
      ladeBuecher(),
    ])
    if (anfrage !== letzteAnfrage) return
    ausleihen.value = geladeneAusleihen.sort(vergleiche)
    buecher.value = new Map(geladeneBuecher.map((buch) => [buch.id, buch]))
    geladen.value = true
  } catch (error) {
    if (anfrage !== letzteAnfrage) return
    geladen.value = false
    fehler.value = error.message || 'Unbekannter Fehler.'
  } finally {
    if (anfrage === letzteAnfrage) laden.value = false
  }
}

function filterSetzen(wert) {
  if (wert === anzeige.value) return
  router.push({ query: { ...route.query, anzeige: wert === 'alle' ? 'alle' : undefined } })
}

// Auch nach einem Fehler neu laden: Bei 404/409 war die Liste veraltet.
async function nachAktion(ergebnis) {
  meldung.value = null
  await ladenAusleihen()
  meldung.value = ergebnis
}

watch(
  anzeige,
  () => {
    meldung.value = null
    ladenAusleihen()
  },
  { immediate: true },
)
</script>

<template>
  <section>
    <header class="seitenkopf">
      <div>
        <h1>Ausleihen</h1>
        <p>Ausleihen der Bücherei ansehen, zurückgeben und verlängern.</p>
      </div>
    </header>

    <AktionsMeldung :meldung="meldung" />

    <div class="karte">
      <div class="werkzeugleiste" role="group" aria-label="Ausleihen filtern">
        <button
          v-for="filter in FILTER"
          :key="filter.wert"
          type="button"
          class="button"
          :class="{ 'button--primary': anzeige === filter.wert }"
          :aria-pressed="anzeige === filter.wert"
          @click="filterSetzen(filter.wert)"
        >
          {{ filter.text }}
        </button>
      </div>

      <template v-if="fehler">
        <p class="fehler" role="alert">
          Ausleihen konnten nicht geladen werden: {{ fehler }}
        </p>
        <div class="formular-aktionen formular-aktionen--abstand">
          <button type="button" class="button" @click="ladenAusleihen">
            Erneut versuchen
          </button>
        </div>
      </template>
      <p v-else-if="!geladen" class="leer">Lade Ausleihen …</p>
      <!-- Beim Neuladen bleibt die Tabelle stehen, nur ihre Knöpfe sind gesperrt. -->
      <AusleihenTabelle
        v-else-if="ausleihen.length"
        :ausleihen="ausleihen"
        :buecher="buecher"
        :gesperrt="laden"
        @erledigt="nachAktion"
      />
      <p v-else class="leer">
        {{ anzeige === 'offen' ? 'Keine offenen Ausleihen.' : 'Keine Ausleihen vorhanden.' }}
      </p>
    </div>
  </section>
</template>
