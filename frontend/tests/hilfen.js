import { flushPromises, mount } from '@vue/test-utils'
import { vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import App from '../src/App.vue'
import echterRouter from '../src/router'

/** Antwort wie von Flask: JSON mit Statuscode, bei 204 ohne Inhalt. */
export function antwort(status, daten) {
  return new Response(status === 204 ? null : JSON.stringify(daten), { status })
}

/**
 * Ersetzt fetch durch ein kleines Backend.
 * routen = { 'GET /api/buecher': ({ query, daten }) => antwort(200, [...]) }
 * Liefert die Liste aller Aufrufe. Nicht vorgesehene Aufrufe ergeben einen 500.
 */
export function fakeBackend(routen) {
  const aufrufe = []
  vi.stubGlobal('fetch', async (url, optionen = {}) => {
    const { pathname, searchParams } = new URL(url, 'http://test')
    const aufruf = {
      route: `${optionen.method ?? 'GET'} ${pathname}`,
      query: Object.fromEntries(searchParams),
      daten: optionen.body ? JSON.parse(optionen.body) : undefined,
    }
    aufrufe.push(aufruf)
    const behandeln = routen[aufruf.route]
    if (!behandeln) return antwort(500, { fehler: `Unerwartet: ${aufruf.route}` })
    return behandeln(aufruf)
  })
  return aufrufe
}

/** Startet die ganze App mit den echten Routen auf der angegebenen Seite. */
export async function oeffne(pfad) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: echterRouter.options.routes,
  })
  router.push(pfad)
  await router.isReady()
  // attachTo: nur Elemente im Dokument können den Fokus bekommen.
  const seite = mount(App, { attachTo: document.body, global: { plugins: [router] } })
  await flushPromises()
  return { seite, router }
}

/** Knopf oder Link im Hauptinhalt über sichtbaren Text oder aria-label finden. */
export function knopf(seite, text) {
  const treffer = seite
    .findAll('main button, main a')
    .find((e) => e.text() === text || e.attributes('aria-label') === text)
  if (!treffer) throw new Error(`Kein Knopf „${text}“ gefunden`)
  return treffer
}

export async function klicke(seite, text) {
  await knopf(seite, text).trigger('click')
  await flushPromises()
}

export async function absenden(seite, formular = 'form') {
  await seite.find(formular).trigger('submit')
  await flushPromises()
}

export function buch(id, werte = {}) {
  return {
    id,
    titel: `Buch ${id}`,
    autor: 'Test Autor',
    isbn: '',
    erscheinungsjahr: 2000,
    genre: 'Roman',
    verfuegbar: true,
    ...werte,
  }
}

export function ausleihe(id, werte = {}) {
  return {
    id,
    buch_id: id,
    mitglied: 'Anna Schmidt',
    mitglied_id: 1,
    ausgeliehen_am: '2026-12-01',
    rueckgabe_am: '2026-12-29',
    zurueckgegeben_am: null,
    verlaengerungen: 0,
    ...werte,
  }
}
