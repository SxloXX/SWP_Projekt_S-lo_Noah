<script setup>
import { onMounted, ref } from 'vue'
import { ladeMitglieder, leiheBuchAus } from '../api/buecher'
import { LEIHFRIST_TAGE, formatiereDatum } from '../utils/ausleihe'

/**
 * Ein verfügbares Buch an ein Mitglied ausleihen.
 *
 * `erledigt` meldet { art, text }, wenn die Seite neu laden soll: nach Erfolg
 * und bei 404/409 (Buch inzwischen weg oder schon ausgeliehen). Alle anderen
 * Fehler bleiben hier im Formular, damit die Auswahl erhalten bleibt.
 */
const props = defineProps({
  buchId: {
    type: Number,
    required: true,
  },
  gesperrt: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['erledigt'])

const mitglieder = ref([])
const laden = ref(true)
const ladeFehler = ref('')
const mitgliedId = ref('')
const feldFehler = ref('')
const fehler = ref('')
const speichert = ref(false)
const auswahl = ref(null)

async function mitgliederLaden() {
  laden.value = true
  ladeFehler.value = ''
  try {
    mitglieder.value = await ladeMitglieder()
  } catch (error) {
    ladeFehler.value = error.message || 'Unbekannter Fehler.'
  } finally {
    laden.value = false
  }
}

function feldFehlerZeigen(text) {
  feldFehler.value = text
  auswahl.value?.focus()
}

async function ausleihen() {
  if (speichert.value || props.gesperrt) return
  fehler.value = ''
  feldFehler.value = ''
  if (!mitgliedId.value) {
    feldFehlerZeigen('Bitte ein Mitglied auswählen.')
    return
  }

  speichert.value = true
  try {
    const ausleihe = await leiheBuchAus({
      buch_id: props.buchId,
      mitglied_id: mitgliedId.value,
    })
    emit('erledigt', {
      art: 'erfolg',
      text: `An ${ausleihe.mitglied} ausgeliehen, Rückgabe bis ${formatiereDatum(ausleihe.rueckgabe_am)}.`,
    })
  } catch (error) {
    const text = error.message || 'Buch konnte nicht ausgeliehen werden.'
    if (error.status === 404 || error.status === 409) {
      emit('erledigt', { art: 'fehler', text })
      // Auch das Mitglied kann fehlen – Auswahl frisch laden.
      mitgliedId.value = ''
      mitgliederLaden()
    } else if (error.status === 400 && error.felder?.mitglied_id) {
      feldFehlerZeigen(`Mitglied ${error.felder.mitglied_id}`)
    } else {
      const felder = Object.entries(error.felder ?? {})
      fehler.value = [text, ...felder.map(([name, meldung]) => `${name}: ${meldung}`)].join(' · ')
    }
  } finally {
    speichert.value = false
  }
}

onMounted(mitgliederLaden)
</script>

<template>
  <p v-if="laden" class="leer">Lade Mitglieder …</p>

  <template v-else-if="ladeFehler">
    <p class="fehler" role="alert">
      Mitglieder konnten nicht geladen werden: {{ ladeFehler }}
    </p>
    <div class="formular-aktionen formular-aktionen--abstand">
      <button type="button" class="button" @click="mitgliederLaden">
        Erneut versuchen
      </button>
    </div>
  </template>

  <p v-else-if="!mitglieder.length" class="leer">
    Es gibt noch keine Mitglieder, an die das Buch ausgeliehen werden kann.
  </p>

  <form v-else class="formular" novalidate @submit.prevent="ausleihen">
    <p v-if="fehler" class="fehler" role="alert">{{ fehler }}</p>
    <div class="feld">
      <label for="ausleihe-mitglied">
        Mitglied<span aria-hidden="true"> *</span>
      </label>
      <select
        id="ausleihe-mitglied"
        ref="auswahl"
        v-model="mitgliedId"
        required
        :aria-invalid="feldFehler ? 'true' : undefined"
        :aria-describedby="
          feldFehler ? 'ausleihe-hinweis ausleihe-fehler' : 'ausleihe-hinweis'
        "
        @change="feldFehler = ''"
      >
        <option value="" disabled>Bitte auswählen …</option>
        <option v-for="mitglied in mitglieder" :key="mitglied.id" :value="mitglied.id">
          {{ mitglied.name }} ({{ mitglied.email }})
        </option>
      </select>
      <small id="ausleihe-hinweis" class="feld-hinweis">
        Die Leihfrist beträgt {{ LEIHFRIST_TAGE }} Tage.
      </small>
      <p v-if="feldFehler" id="ausleihe-fehler" class="feld-fehler">{{ feldFehler }}</p>
    </div>
    <div class="formular-aktionen">
      <button
        type="submit"
        class="button button--primary"
        :disabled="speichert || gesperrt"
      >
        {{ speichert ? 'Speichert …' : 'Ausleihen' }}
      </button>
    </div>
  </form>
</template>
