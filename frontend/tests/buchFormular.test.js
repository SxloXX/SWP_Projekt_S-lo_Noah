import { describe, expect, it } from 'vitest'
import { absenden, antwort, buch, fakeBackend, oeffne } from './hilfen'

describe('Buch anlegen', () => {
  it('zeigt Fehler am Feld, setzt den Fokus und schickt nichts ab', async () => {
    const aufrufe = fakeBackend({})
    const { seite } = await oeffne('/buecher/neu')
    await seite.find('#feld-titel').setValue('Momo')
    await absenden(seite)

    const autor = seite.find('#feld-autor')
    expect(seite.find('#fehler-autor').text()).toContain('Pflichtfeld')
    expect(autor.attributes()).toMatchObject({
      'aria-invalid': 'true',
      'aria-describedby': 'fehler-autor',
    })
    expect(document.activeElement).toBe(autor.element)
    expect(seite.find('#fehler-titel').exists()).toBe(false)
    expect(aufrufe).toEqual([])

    await autor.setValue('M')
    expect(seite.find('#fehler-autor').exists()).toBe(false)
  })

  it('speichert bereinigte Werte und öffnet die Detailseite', async () => {
    const aufrufe = fakeBackend({
      'POST /api/buecher': () => antwort(201, buch(7)),
      'GET /api/buecher/7': () => antwort(200, buch(7)),
      'GET /api/ausleihen': () => antwort(200, []),
      'GET /api/mitglieder': () => antwort(200, []),
    })
    const { seite, router } = await oeffne('/buecher/neu')
    await seite.find('#feld-titel').setValue('  Momo ')
    await seite.find('#feld-autor').setValue('Michael Ende')
    await seite.find('#feld-erscheinungsjahr').setValue(0)
    await absenden(seite)

    expect(aufrufe[0].daten).toEqual({
      titel: 'Momo',
      autor: 'Michael Ende',
      isbn: '',
      erscheinungsjahr: 0,
      genre: '',
    })
    expect(router.currentRoute.value.path).toBe('/buecher/7')
  })

  it('zeigt Feldfehler des Backends am Feld und behält die Eingaben', async () => {
    fakeBackend({
      'POST /api/buecher': () =>
        antwort(400, { fehler: 'Ungültig', felder: { isbn: 'ISBN gibt es schon' } }),
    })
    const { seite } = await oeffne('/buecher/neu')
    await seite.find('#feld-titel').setValue('Momo')
    await seite.find('#feld-autor').setValue('Michael Ende')
    await absenden(seite)

    expect(seite.find('#fehler-isbn').text()).toBe('ISBN gibt es schon')
    expect(seite.find('#feld-titel').element.value).toBe('Momo')
  })
})

describe('Buch ändern', () => {
  it('füllt das Formular und schickt verfuegbar nicht mit', async () => {
    const aufrufe = fakeBackend({
      'GET /api/buecher/3': () => antwort(200, buch(3, { titel: 'Alt', isbn: null })),
      'PUT /api/buecher/3': () => antwort(200, buch(3)),
    })
    const { seite } = await oeffne('/buecher/3/bearbeiten')
    expect(seite.find('#feld-titel').element.value).toBe('Alt')

    await seite.find('#feld-titel').setValue('Neu')
    await absenden(seite)
    expect(aufrufe.find((aufruf) => aufruf.route === 'PUT /api/buecher/3').daten).toEqual({
      titel: 'Neu',
      autor: 'Test Autor',
      isbn: '',
      erscheinungsjahr: 2000,
      genre: 'Roman',
    })
  })

  it('meldet ein Buch, das es nicht gibt', async () => {
    fakeBackend({ 'GET /api/buecher/99': () => antwort(404, { fehler: 'weg' }) })
    const { seite } = await oeffne('/buecher/99/bearbeiten')
    expect(seite.find('[role=alert]').text()).toContain('mit der ID 99 gibt es nicht')
    expect(seite.find('form').exists()).toBe(false)
  })
})
