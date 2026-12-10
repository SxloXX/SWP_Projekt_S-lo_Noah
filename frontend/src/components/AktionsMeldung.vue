<script setup>
import { nextTick, ref, watch } from 'vue'

/**
 * Ergebnis einer Aktion (Ausleihen, Zurückgeben, Verlängern).
 * meldung = { art: 'erfolg' | 'fehler', text } oder null.
 */
const props = defineProps({
  meldung: {
    type: Object,
    default: null,
  },
})

const element = ref(null)

// Nach einer Aktion verschwindet oft der geklickte Knopf (z. B. „Zurückgeben“).
// Der Fokus springt deshalb auf die Meldung, statt verloren zu gehen – von dort
// geht es mit Tab direkt in der Tabelle weiter.
watch(
  () => props.meldung,
  async (meldung) => {
    if (!meldung) return
    await nextTick()
    element.value?.focus()
  },
)
</script>

<template>
  <p
    v-if="meldung"
    ref="element"
    class="aktionsmeldung"
    :class="meldung.art"
    :role="meldung.art === 'fehler' ? 'alert' : 'status'"
    tabindex="-1"
  >
    {{ meldung.text }}
  </p>
</template>
