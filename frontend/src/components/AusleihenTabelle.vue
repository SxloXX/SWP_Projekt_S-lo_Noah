<script setup>
import { ref } from 'vue'
import { gibAusleiheZurueck, verlaengereAusleihe } from '../api/buecher'
import {
  AUSLEIH_STATUS_TEXT,
  MAX_VERLAENGERUNGEN,
  ausleihStatus,
  formatiereDatum,
  istOffen,
} from '../utils/ausleihe'

/**
 * Tabelle mit Ausleihen samt „Zurückgeben“ und „Verlängern“. Genutzt auf der
 * Detailseite und in der Ausleihen-Übersicht.
 *
 * Nach jeder Aktion – auch nach einer fehlgeschlagenen – meldet `erledigt`
 * das Ergebnis { art, text }. Die View lädt dann neu, denn bei 404/409 ist
 * die angezeigte Liste veraltet.
 */
const props = defineProps({
  ausleihen: {
    type: Array,
    required: true,
  },
  // Map Buch-ID → Buch. Ist sie gesetzt, gibt es eine Spalte „Buch“.
  buecher: {
    type: Map,
    default: null,
  },
  // true, solange die View neu lädt: keine Aktion auf veralteten Zeilen.
  gesperrt: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['erledigt'])

// { id, aktion } der laufenden Aktion, sonst null.
const laufend = ref(null)

function buchTitel(ausleihe) {
  return props.buecher?.get(ausleihe.buch_id)?.titel ?? `Buch #${ausleihe.buch_id}`
}

// Mehrere Zeilen haben gleich beschriftete Knöpfe. Der Zusatz sagt
// Screenreadern, zu welcher Ausleihe der Knopf gehört.
function zeilenName(ausleihe) {
  return props.buecher ? `${buchTitel(ausleihe)}, ${ausleihe.mitglied}` : ausleihe.mitglied
}

function darfVerlaengern(ausleihe) {
  return ausleihe.verlaengerungen < MAX_VERLAENGERUNGEN
}

function laeuft(ausleihe, aktion) {
  return laufend.value?.id === ausleihe.id && laufend.value.aktion === aktion
}

async function ausfuehren(ausleihe, aktion, request, erfolgstext) {
  if (laufend.value || props.gesperrt) return
  laufend.value = { id: ausleihe.id, aktion }
  let meldung
  try {
    meldung = { art: 'erfolg', text: erfolgstext(await request(ausleihe.id)) }
  } catch (error) {
    meldung = { art: 'fehler', text: error.message || 'Aktion fehlgeschlagen.' }
  } finally {
    laufend.value = null
  }
  emit('erledigt', meldung)
}

function zurueckgeben(ausleihe) {
  // Eine Rückgabe lässt sich nicht rückgängig machen, deshalb nachfragen.
  if (!window.confirm(`Rückgabe von ${ausleihe.mitglied} eintragen?`)) return
  ausfuehren(
    ausleihe,
    'rueckgabe',
    gibAusleiheZurueck,
    () => `Rückgabe von ${ausleihe.mitglied} eingetragen.`,
  )
}

function verlaengern(ausleihe) {
  ausfuehren(
    ausleihe,
    'verlaengerung',
    verlaengereAusleihe,
    (neu) =>
      `Ausleihe von ${neu.mitglied} verlängert bis ${formatiereDatum(neu.rueckgabe_am)}.`,
  )
}
</script>

<template>
  <div class="tabellenrahmen">
    <table :aria-busy="gesperrt || undefined">
      <thead>
        <tr>
          <th v-if="buecher" scope="col" class="spalte-fest">Buch</th>
          <th scope="col" :class="{ 'spalte-fest': !buecher }">Mitglied</th>
          <th scope="col">Ausgeliehen am</th>
          <th scope="col">Rückgabe bis</th>
          <th scope="col">Verlängert</th>
          <th scope="col">Status</th>
          <th scope="col">Aktionen</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="ausleihe in ausleihen" :key="ausleihe.id">
          <td v-if="buecher" class="spalte-fest">
            <RouterLink
              v-if="buecher.has(ausleihe.buch_id)"
              :to="`/buecher/${ausleihe.buch_id}`"
            >
              {{ buchTitel(ausleihe) }}
            </RouterLink>
            <template v-else>{{ buchTitel(ausleihe) }}</template>
          </td>
          <td :class="{ 'spalte-fest': !buecher }">{{ ausleihe.mitglied }}</td>
          <td>{{ formatiereDatum(ausleihe.ausgeliehen_am) }}</td>
          <td>{{ formatiereDatum(ausleihe.rueckgabe_am) }}</td>
          <td>{{ ausleihe.verlaengerungen }} von {{ MAX_VERLAENGERUNGEN }}</td>
          <td>
            <span class="status" :class="`status--${ausleihStatus(ausleihe)}`">
              {{ AUSLEIH_STATUS_TEXT[ausleihStatus(ausleihe)] }}
            </span>
            <small v-if="!istOffen(ausleihe)" class="status-datum">
              am {{ formatiereDatum(ausleihe.zurueckgegeben_am) }}
            </small>
          </td>
          <td>
            <div v-if="istOffen(ausleihe)" class="aktionen">
              <button
                type="button"
                class="button"
                :disabled="gesperrt || laufend !== null"
                :aria-label="`Zurückgeben: ${zeilenName(ausleihe)}`"
                @click="zurueckgeben(ausleihe)"
              >
                {{ laeuft(ausleihe, 'rueckgabe') ? 'Speichert …' : 'Zurückgeben' }}
              </button>
              <button
                type="button"
                class="button"
                :disabled="gesperrt || laufend !== null || !darfVerlaengern(ausleihe)"
                :title="
                  darfVerlaengern(ausleihe)
                    ? undefined
                    : `Höchstens ${MAX_VERLAENGERUNGEN} Verlängerungen möglich`
                "
                :aria-label="`Verlängern: ${zeilenName(ausleihe)}`"
                @click="verlaengern(ausleihe)"
              >
                {{ laeuft(ausleihe, 'verlaengerung') ? 'Speichert …' : 'Verlängern' }}
              </button>
            </div>
            <template v-else>–</template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
