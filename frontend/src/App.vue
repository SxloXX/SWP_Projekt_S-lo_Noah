<script setup>
import { RouterLink, RouterView } from 'vue-router'

// „Zum Inhalt springen“: setzt den Fokus direkt auf den Hauptinhalt, damit
// Tastatur- und Screenreader-Nutzer:innen nicht jedes Mal durch die
// Navigation müssen. Ein Button statt eines #-Links, damit der Vue Router
// die URL nicht ändert.
function zumInhalt() {
  document.getElementById('inhalt')?.focus()
}
</script>

<template>
  <div class="app">
    <button type="button" class="zum-inhalt" @click="zumInhalt">
      Zum Inhalt springen
    </button>

    <header class="app-header">
      <RouterLink class="logo" to="/">📚 Bücherei-Portal</RouterLink>
      <nav class="app-nav" aria-label="Hauptnavigation">
        <RouterLink to="/buecher">Bücher</RouterLink>
        <RouterLink to="/ausleihen">Ausleihen</RouterLink>
      </nav>
    </header>

    <main id="inhalt" class="app-main" tabindex="-1">
      <RouterView />
    </main>

    <footer class="app-footer">SWP-Projekt · Flask + Vue</footer>
  </div>
</template>
