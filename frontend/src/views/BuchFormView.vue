<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { aendereBuch, ladeBuch, legeBuchAn } from '../api/buecher'
import { istNichtGefunden } from '../api/client'

const props = defineProps({
  id: {
    type: [String, Number],
    default: null,
  },
})

const router = useRouter()

const LEERES_FORMULAR = {
  titel: '',
  autor: '',
  isbn: '',
  erscheinungsjahr: null,
  genre: '',
  verfuegbar: true,
}

// Dieselbe Komponente dient für /buecher/neu und /buecher/:id/bearbeiten.
// Vue Router verwendet sie beim Wechsel zwischen diesen Routen weiter,
// deshalb hängt alles an props.id statt an einem einmaligen Startwert.
const istBearbeitung = computed(() => props.id !== null && props.id !== undefined)

const formular = reactive({ ...LEERES_FORMULAR })
const laden = ref(false)
const ladeFehler = ref('')
const speichert = ref(false)
const fehler = ref('')

// ID des Buchs, zu dem die Formulardaten gerade gehören. Gespeichert wird
// nur, wenn sie zur aktuellen Route passt.
const geladeneId = ref(null)
let letzteAnfrage = 0

const kannSpeichern = computed(
  () =>
    !speichert.value &&
    !laden.value &&
    (!istBearbeitung.value || geladeneId.value === Number(props.id)),
)

async function formularVorbereiten() {
  const anfrage = ++letzteAnfrage
  Object.assign(formular, LEERES_FORMULAR)
  geladeneId.value = null
  fehler.value = ''
  ladeFehler.value = ''

  if (!istBearbeitung.value) {
    laden.value = false
    return
  }

  const buchId = Number(props.id)
  laden.value = true
  try {
    const buch = await ladeBuch(buchId)
    if (anfrage !== letzteAnfrage) return
    const { titel, autor, isbn, erscheinungsjahr, genre, verfuegbar } = buch
    Object.assign(formular, {
      titel,
      autor,
      isbn,
      erscheinungsjahr,
      genre,
      verfuegbar,
    })
    geladeneId.value = buchId
  } catch (error) {
    if (anfrage !== letzteAnfrage) return
    ladeFehler.value = istNichtGefunden(error)
      ? `Ein Buch mit der ID ${buchId} gibt es nicht (mehr).`
      : error.message || 'Buch konnte nicht geladen werden.'
  } finally {
    if (anfrage === letzteAnfrage) laden.value = false
  }
}

async function speichern() {
  if (!kannSpeichern.value) return
  if (!formular.titel.trim() || !formular.autor.trim()) {
    fehler.value = 'Titel und Autor:in sind Pflichtfelder.'
    return
  }

  const daten = {
    ...formular,
    titel: formular.titel.trim(),
    autor: formular.autor.trim(),
    erscheinungsjahr: formular.erscheinungsjahr || null,
  }

  speichert.value = true
  fehler.value = ''
  try {
    const gespeichert = istBearbeitung.value
      ? await aendereBuch(geladeneId.value, daten)
      : await legeBuchAn(daten)
    router.push(`/buecher/${gespeichert.id}`)
  } catch (error) {
    fehler.value = error.message || 'Buch konnte nicht gespeichert werden.'
  } finally {
    speichert.value = false
  }
}

watch(() => props.id, formularVorbereiten, { immediate: true })
</script>

<template>
  <section>
    <RouterLink to="/buecher" class="zurueck">← Zurück zur Liste</RouterLink>
    <header class="seitenkopf">
      <div>
        <h1>{{ istBearbeitung ? 'Buch ändern' : 'Neues Buch' }}</h1>
        <p>
          {{
            istBearbeitung
              ? 'Die Angaben des Buches bearbeiten.'
              : 'Ein neues Buch in den Bestand aufnehmen.'
          }}
        </p>
      </div>
    </header>

    <div v-if="laden" class="karte">
      <p class="leer">Lade Buch …</p>
    </div>

    <div v-else-if="ladeFehler" class="karte">
      <p class="fehler">{{ ladeFehler }}</p>
      <div class="formular-aktionen formular-aktionen--abstand">
        <button type="button" class="button" @click="formularVorbereiten">
          Erneut versuchen
        </button>
        <RouterLink to="/buecher" class="button">Zurück zur Bücherliste</RouterLink>
      </div>
    </div>

    <form v-else class="karte formular" @submit.prevent="speichern">
      <p v-if="fehler" class="fehler">{{ fehler }}</p>

      <label>
        Titel *
        <input v-model="formular.titel" type="text" required />
      </label>
      <label>
        Autor:in *
        <input v-model="formular.autor" type="text" required />
      </label>
      <label>
        ISBN
        <input v-model="formular.isbn" type="text" />
      </label>
      <label>
        Erscheinungsjahr
        <input v-model="formular.erscheinungsjahr" type="number" min="0" />
      </label>
      <label>
        Genre
        <input v-model="formular.genre" type="text" />
      </label>
      <label class="checkbox">
        <input v-model="formular.verfuegbar" type="checkbox" />
        Verfügbar
      </label>

      <div class="formular-aktionen">
        <button
          type="submit"
          class="button button--primary"
          :disabled="!kannSpeichern"
        >
          {{
            speichert
              ? 'Speichert …'
              : istBearbeitung
                ? 'Speichern'
                : 'Anlegen'
          }}
        </button>
        <RouterLink to="/buecher" class="button">Abbrechen</RouterLink>
      </div>
    </form>
  </section>
</template>
