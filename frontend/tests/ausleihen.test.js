import { describe, expect, it } from 'vitest'
import { absenden, antwort, ausleihe, buch, fakeBackend, klicke, knopf, oeffne } from './hilfen'

const status = (seite) => seite.findAll('tbody .status').map((e) => e.text())

describe('Ausleihen-Übersicht', () => {
  const uebersicht = (liste, weitere = {}) =>
    fakeBackend({
      'GET /api/ausleihen': ({ query }) =>
        antwort(200, liste.filter((eintrag) => !query.aktiv || !eintrag.zurueckgegeben_am)),
      'GET /api/buecher': () => antwort(200, [buch(1), buch(2), buch(3)]),
      ...weitere,
    })

  it('zeigt offene Ausleihen, die am längsten fällige zuerst', async () => {
    uebersicht([
      ausleihe(1),
      ausleihe(2, { rueckgabe_am: '2026-12-09' }),
      ausleihe(3, { zurueckgegeben_am: '2026-12-05' }),
    ])
    const { seite, router } = await oeffne('/ausleihen')
    expect(status(seite)).toEqual(['Überfällig', 'Aktiv'])

    await klicke(seite, 'Alle')
    expect(status(seite)).toEqual(['Überfällig', 'Aktiv', 'Zurückgegeben'])
    expect(router.currentRoute.value.query).toEqual({ anzeige: 'alle' })
    expect(knopf(seite, 'Alle').attributes('aria-pressed')).toBe('true')
  })

  it('verlängert und setzt den Fokus auf die Meldung', async () => {
    const eintrag = ausleihe(1, { verlaengerungen: 1 })
    uebersicht([eintrag], {
      'PUT /api/ausleihen/1/verlaengerung': () => {
        Object.assign(eintrag, { verlaengerungen: 2, rueckgabe_am: '2027-01-12' })
        return antwort(200, eintrag)
      },
    })
    const { seite } = await oeffne('/ausleihen')
    await klicke(seite, 'Verlängern: Buch 1, Anna Schmidt')

    const meldung = seite.find('[role=status]')
    expect(meldung.text()).toBe('Ausleihe von Anna Schmidt verlängert bis 12.01.2027.')
    expect(document.activeElement).toBe(meldung.element)
    // Schon zweimal verlängert: ein drittes Mal geht nicht.
    expect(knopf(seite, 'Verlängern: Buch 1, Anna Schmidt').element.disabled).toBe(true)
  })

  it('gibt erst nach der Rückfrage zurück', async () => {
    const eintrag = ausleihe(1)
    const aufrufe = uebersicht([eintrag], {
      'PUT /api/ausleihen/1/rueckgabe': () => {
        eintrag.zurueckgegeben_am = '2026-12-10'
        return antwort(200, eintrag)
      },
    })
    const rueckgaben = () =>
      aufrufe.filter((aufruf) => aufruf.route.endsWith('/rueckgabe')).length
    const { seite } = await oeffne('/ausleihen')

    window.confirm.mockReturnValueOnce(false)
    await klicke(seite, 'Zurückgeben: Buch 1, Anna Schmidt')
    expect(rueckgaben()).toBe(0)

    await klicke(seite, 'Zurückgeben: Buch 1, Anna Schmidt')
    expect(rueckgaben()).toBe(1)
    expect(seite.text()).toContain('Keine offenen Ausleihen.')
  })

  it('zeigt einen 409 und lädt die veraltete Liste neu', async () => {
    const eintrag = ausleihe(1)
    uebersicht([eintrag], {
      'PUT /api/ausleihen/1/rueckgabe': () => {
        eintrag.zurueckgegeben_am = '2026-12-10'
        return antwort(409, { fehler: 'Buch wurde bereits zurückgegeben' })
      },
    })
    const { seite } = await oeffne('/ausleihen')
    await klicke(seite, 'Zurückgeben: Buch 1, Anna Schmidt')
    expect(seite.find('[role=alert]').text()).toBe('Buch wurde bereits zurückgegeben')
    expect(seite.find('tbody').exists()).toBe(false)
  })
})

describe('Detailseite', () => {
  /** Verfügbares Buch 1. Nach dem POST ist es an Jonas Weber ausgeliehen. */
  function detail(weitere = {}) {
    let ausgeliehen = null
    return fakeBackend({
      'GET /api/buecher/1': () => antwort(200, buch(1, { verfuegbar: !ausgeliehen })),
      'GET /api/ausleihen': () => antwort(200, ausgeliehen ? [ausgeliehen] : []),
      'GET /api/mitglieder': () =>
        antwort(200, [{ id: 5, name: 'Jonas Weber', email: 'jonas@example.org' }]),
      'POST /api/ausleihen': () => {
        ausgeliehen = ausleihe(9, {
          buch_id: 1,
          mitglied: 'Jonas Weber',
          rueckgabe_am: '2027-01-07',
        })
        return antwort(201, ausgeliehen)
      },
      ...weitere,
    })
  }
  const gesendet = (aufrufe) => aufrufe.find((aufruf) => aufruf.route.startsWith('POST'))

  it('verlangt ein Mitglied', async () => {
    const aufrufe = detail()
    const { seite } = await oeffne('/buecher/1')
    await absenden(seite)
    expect(seite.find('#ausleihe-fehler').text()).toBe('Bitte ein Mitglied auswählen.')
    expect(document.activeElement.id).toBe('ausleihe-mitglied')
    expect(gesendet(aufrufe)).toBeUndefined()
  })

  it('leiht das Buch aus und blendet das Formular aus', async () => {
    const aufrufe = detail()
    const { seite } = await oeffne('/buecher/1')
    await seite.find('select').setValue(5)
    await absenden(seite)
    expect(gesendet(aufrufe).daten).toEqual({ buch_id: 1, mitglied_id: 5 })
    expect(seite.find('[role=status]').text()).toBe(
      'An Jonas Weber ausgeliehen, Rückgabe bis 07.01.2027.',
    )
    expect(seite.find('form').exists()).toBe(false)
    expect(status(seite)).toEqual(['Aktiv'])
  })

  it('zeigt das Buch auch, wenn die Ausleihen nicht laden', async () => {
    detail({ 'GET /api/ausleihen': () => antwort(500, { fehler: 'kaputt' }) })
    const { seite } = await oeffne('/buecher/1')
    expect(seite.find('h1').text()).toBe('Buch 1')
    expect(seite.find('[role=alert]').text()).toBe(
      'Ausleihen konnten nicht geladen werden: kaputt',
    )
  })

  it.each([
    [404, 'Buch nicht gefunden'],
    [500, 'Buch konnte nicht geladen werden'],
  ])('unterscheidet Fehler: %i zeigt „%s“', async (code, titel) => {
    detail({ 'GET /api/buecher/1': () => antwort(code, { fehler: 'Fehler' }) })
    const { seite } = await oeffne('/buecher/1')
    expect(seite.find('h1').text()).toBe(titel)
  })
})
