import { flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { antwort, buch, fakeBackend, klicke, knopf, oeffne } from './hilfen'

/** Backend mit `anzahl` Büchern, das wie Flask seitenweise antwortet. */
function listenBackend(anzahl, weitere = {}) {
  let buecher = Array.from({ length: anzahl }, (_, i) => buch(i + 1))
  const aufrufe = fakeBackend({
    'GET /api/buecher': ({ query }) => {
      // Ohne Seitenangabe (für die Genre-Auswahl) kommt ein Array.
      if (!query.seite) return antwort(200, buecher)
      const start = (query.seite - 1) * 10
      return antwort(200, {
        ergebnisse: buecher.slice(start, start + 10),
        gesamt: buecher.length,
        seite: Number(query.seite),
        pro_seite: 10,
      })
    },
    ...weitere,
  })
  return {
    aufrufe,
    letzteAbfrage: () => aufrufe.filter((aufruf) => aufruf.query.seite).at(-1).query,
    entferne(id) {
      buecher = buecher.filter((eintrag) => eintrag.id !== id)
    },
  }
}

const zeilen = (seite) => seite.findAll('tbody tr')

describe('Bücherliste', () => {
  it('blättert durch die Seiten', async () => {
    listenBackend(13)
    const { seite, router } = await oeffne('/buecher')
    expect(zeilen(seite)).toHaveLength(10)
    expect(knopf(seite, '← Zurück').element.disabled).toBe(true)

    await klicke(seite, 'Weiter →')
    expect(zeilen(seite)).toHaveLength(3)
    expect(seite.text()).toContain('11–13 von 13 Büchern')
    expect(knopf(seite, 'Weiter →').element.disabled).toBe(true)
    expect(router.currentRoute.value.query).toEqual({ seite: '2' })
  })

  it('springt von einer zu hohen Seite auf die letzte', async () => {
    listenBackend(13)
    const { seite, router } = await oeffne('/buecher?seite=99')
    expect(router.currentRoute.value.query.seite).toBe('2')
    expect(zeilen(seite)).toHaveLength(3)
  })

  it('sortiert erst auf-, dann absteigend und beginnt wieder auf Seite 1', async () => {
    const { letzteAbfrage } = listenBackend(13)
    const { seite, router } = await oeffne('/buecher?seite=2')
    const spalteTitel = () => seite.findAll('th')[1]

    await spalteTitel().find('button').trigger('click')
    await flushPromises()
    expect(spalteTitel().attributes('aria-sort')).toBe('ascending')
    expect(router.currentRoute.value.query).toEqual({ sortierung: 'titel' })

    await spalteTitel().find('button').trigger('click')
    await flushPromises()
    expect(spalteTitel().attributes('aria-sort')).toBe('descending')
    expect(letzteAbfrage()).toMatchObject({ sortierung: 'titel', richtung: 'ab', seite: '1' })
  })

  it('sucht erst nach einer kurzen Tipppause', async () => {
    const { aufrufe, letzteAbfrage } = listenBackend(3)
    const { seite } = await oeffne('/buecher')
    const suche = seite.find('input[type=search]')
    const vorher = aufrufe.length
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    await suche.setValue('Ma')
    await vi.advanceTimersByTimeAsync(200)
    await suche.setValue(' Mann ')
    await vi.advanceTimersByTimeAsync(299)
    expect(aufrufe).toHaveLength(vorher)

    await vi.advanceTimersByTimeAsync(50)
    expect(aufrufe).toHaveLength(vorher + 1)
    expect(letzteAbfrage().suchbegriff).toBe('Mann')
  })

  it('verwirft eine verspätete ältere Antwort', async () => {
    const wartend = {}
    fakeBackend({
      'GET /api/buecher': ({ query }) =>
        query.seite
          ? new Promise((fertig) => (wartend[query.genre ?? 'alle'] = fertig))
          : antwort(200, []),
    })
    const liste = (titel) =>
      antwort(200, { ergebnisse: [buch(1, { titel })], gesamt: 1, seite: 1, pro_seite: 10 })
    const { seite, router } = await oeffne('/buecher')
    await router.push('/buecher?genre=Krimi')
    await flushPromises()

    wartend.Krimi(liste('Neu'))
    await flushPromises()
    wartend.alle(liste('Veraltet'))
    await flushPromises()
    expect(seite.find('tbody').text()).toContain('Neu')
    expect(seite.find('tbody').text()).not.toContain('Veraltet')
  })

  it('löscht erst nach der Rückfrage und lädt dann neu', async () => {
    const backend = listenBackend(2, {
      'DELETE /api/buecher/1': () => {
        backend.entferne(1)
        return antwort(204)
      },
    })
    const { seite } = await oeffne('/buecher')
    window.confirm.mockReturnValueOnce(false)
    await klicke(seite, 'Löschen')
    expect(zeilen(seite)).toHaveLength(2)

    await klicke(seite, 'Löschen')
    expect(zeilen(seite)).toHaveLength(1)
  })

  it('lässt die Liste stehen, wenn ein ausgeliehenes Buch nicht löschbar ist', async () => {
    listenBackend(2, {
      'DELETE /api/buecher/1': () => antwort(409, { fehler: 'Buch hat eine aktive Ausleihe' }),
    })
    const { seite } = await oeffne('/buecher')
    await klicke(seite, 'Löschen')
    expect(seite.find('[role=alert]').text()).toBe('Buch hat eine aktive Ausleihe')
    expect(zeilen(seite)).toHaveLength(2)
  })

  it('zeigt eine Meldung, wenn das Backend nicht läuft', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))
    const { seite } = await oeffne('/buecher')
    expect(seite.find('[role=alert]').text()).toContain('Server nicht erreichbar')
  })
})
