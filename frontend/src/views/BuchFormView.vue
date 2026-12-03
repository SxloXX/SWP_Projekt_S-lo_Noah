<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { aendereBuch, ladeBuch, legeBuchAn } from '../api/buecher'
import { istNichtGefunden } from '../api/client'
import { MAX_LAENGE, pruefeBuch } from '../utils/buchValidierung'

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

// Die Eingabefelder des Formulars. `id` und `fehlerId` verbinden Feld,
// Beschriftung und Fehlermeldung (wichtig für Screenreader).
const FELDER = [
  { name: 'titel', label: 'Titel', pflicht: true, typ: 'text' },
  { name: 'autor', label: 'Autor:in', pflicht: true, typ: 'text' },
  { name: 'isbn', label: 'ISBN', hinweis: 'ISBN-10 oder ISBN-13, Bindestriche erlaubt', typ: 'text' },
  { name: 'erscheinungsjahr', label: 'Erscheinungsjahr', typ: 'number' },
  { name: 'genre', label: 'Genre', typ: 'text' },
].map((feld) => ({
  ...feld,
  id: `feld-${feld.name}`,
  fehlerId: `fehler-${feld.name}`,
  hinweisId: `hinweis-${feld.name}`,
  maxlength: MAX_LAENGE[feld.name],
}))

const formular = reactive({ ...LEERES_FORMULAR })
const laden = ref(false)
const ladeFehler = ref('')
const speichert = ref(false)
const fehler = ref('')
// Fehlermeldungen pro Feld, z. B. { isbn: 'Bitte eine ISBN …' }.
const feldFehler = reactive({})

function feldFehlerLeeren() {
  for (const name of Object.keys(feldFehler)) delete feldFehler[name]
}

// Setzt den Fokus auf das erste Feld (in Formular-Reihenfolge) mit Fehler,
// damit Tastatur- und Screenreader-Nutzer:innen direkt dort landen.
async function erstesFehlerfeldFokussieren() {
  await nextTick()
  const erstes = FELDER.find((feld) => feldFehler[feld.name])
  if (erstes) document.getElementById(erstes.id)?.focus()
}

function beschreibung(feld) {
  const ids = []
  if (feld.hinweis) ids.push(feld.hinweisId)
  if (feldFehler[feld.name]) ids.push(feld.fehlerId)
  return ids.join(' ') || undefined
}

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
  feldFehlerLeeren()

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
  fehler.value = ''
  feldFehlerLeeren()
  const pruefung = pruefeBuch(formular)
  if (Object.keys(pruefung).length) {
    Object.assign(feldFehler, pruefung)
    fehler.value = 'Bitte die markierten Felder korrigieren.'
    erstesFehlerfeldFokussieren()
    return
  }

  const jahr = formular.erscheinungsjahr
  const daten = {
    ...formular,
    titel: formular.titel.trim(),
    autor: formular.autor.trim(),
    isbn: formular.isbn.trim(),
    genre: formular.genre.trim(),
    // Nicht `jahr || null`: das Jahr 0 ist laut Vertrag gültig.
    erscheinungsjahr: jahr === '' || jahr === undefined ? null : jahr,
  }

  speichert.value = true
  fehler.value = ''
  try {
    const gespeichert = istBearbeitung.value
      ? await aendereBuch(geladeneId.value, daten)
      : await legeBuchAn(daten)
    router.push(`/buecher/${gespeichert.id}`)
  } catch (error) {
    // 400 mit { felder } vom Backend: Meldungen an die passenden Felder.
    // Felder, die es im Formular nicht gibt, landen in der Meldung oben.
    const felder = error.status === 400 ? error.felder ?? {} : {}
    const bekannt = new Set(FELDER.map((feld) => feld.name))
    const unbekannt = []
    for (const [name, meldung] of Object.entries(felder)) {
      if (bekannt.has(name)) feldFehler[name] = meldung
      else unbekannt.push(`${name}: ${meldung}`)
    }
    if (Object.keys(feldFehler).length) {
      fehler.value = ['Bitte die markierten Felder korrigieren.', ...unbekannt].join(' ')
      erstesFehlerfeldFokussieren()
    } else {
      fehler.value = [error.message || 'Buch konnte nicht gespeichert werden.', ...unbekannt].join(' ')
    }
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

    <!-- novalidate: eigene Meldungen am Feld statt Browser-Pop-ups -->
    <form v-else class="karte formular" novalidate @submit.prevent="speichern">
      <p v-if="fehler" class="fehler" role="alert">{{ fehler }}</p>

      <div v-for="feld in FELDER" :key="feld.name" class="feld">
        <label :for="feld.id">
          {{ feld.label }}<span v-if="feld.pflicht" aria-hidden="true"> *</span>
        </label>
        <input
          :id="feld.id"
          v-model="formular[feld.name]"
          :type="feld.typ"
          :maxlength="feld.maxlength"
          :min="feld.typ === 'number' ? 0 : undefined"
          :required="feld.pflicht || undefined"
          :aria-invalid="feldFehler[feld.name] ? 'true' : undefined"
          :aria-describedby="beschreibung(feld)"
          @input="delete feldFehler[feld.name]"
        />
        <small v-if="feld.hinweis" :id="feld.hinweisId" class="feld-hinweis">
          {{ feld.hinweis }}
        </small>
        <p v-if="feldFehler[feld.name]" :id="feld.fehlerId" class="feld-fehler">
          {{ feldFehler[feld.name] }}
        </p>
      </div>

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
