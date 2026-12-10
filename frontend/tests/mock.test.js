import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Der Mock-Modus (USE_MOCK = true) muss sich wie das Backend verhalten.
 * Der Schalter ist eine Konstante. Das Plugin `mock-modus` in vite.config.js
 * setzt sie beim Import mit ?mock auf true. Jeder Test bekommt frische Daten.
 */
let api
beforeEach(async () => {
  vi.resetModules()
  api = await import('../src/api/buecher.js?mock')
  expect(api.USE_MOCK).toBe(true)
})

describe('Mock-Modus', () => {
  it('zeigt in der Liste denselben Status wie auf der Detailseite', async () => {
    const { ergebnisse } = await api.ladeBuecherSeite()
    expect(ergebnisse.map((buch) => buch.verfuegbar)).toEqual([false, true, false])
    expect((await api.ladeBuch(2)).verfuegbar).toBe(true)
  })

  it('leiht aus, verlängert höchstens zweimal und nimmt zurück', async () => {
    const konflikt = { status: 409 }
    const neu = await api.leiheBuchAus({ buch_id: 2, mitglied_id: 1 })
    expect(neu).toMatchObject({ ausgeliehen_am: '2026-12-10', rueckgabe_am: '2027-01-07' })
    await expect(
      api.leiheBuchAus({ buch_id: 2, mitglied_id: 2 }),
    ).rejects.toMatchObject(konflikt)
    await expect(api.loescheBuch(2)).rejects.toMatchObject(konflikt)

    await api.verlaengereAusleihe(neu.id)
    expect((await api.verlaengereAusleihe(neu.id)).rueckgabe_am).toBe('2027-02-04')
    await expect(api.verlaengereAusleihe(neu.id)).rejects.toMatchObject(konflikt)

    expect((await api.gibAusleiheZurueck(neu.id)).zurueckgegeben_am).toBe('2026-12-10')
    await expect(api.gibAusleiheZurueck(neu.id)).rejects.toMatchObject(konflikt)
    expect((await api.ladeBuch(2)).verfuegbar).toBe(true)
  })

  it('sortiert wie das Backend: Umlaute hinter z, Leeres immer am Ende', async () => {
    await api.legeBuchAn({ titel: 'Ärger', autor: 'X', genre: '' })
    await api.legeBuchAn({ titel: 'zebra', autor: 'X', genre: 'A' })
    const titel = async (params) =>
      (await api.ladeBuecherSeite(params)).ergebnisse.map((buch) => buch.titel)

    expect((await titel({ sortierung: 'titel' })).slice(-2)).toEqual(['zebra', 'Ärger'])
    expect((await titel({ sortierung: 'genre' })).at(-1)).toBe('Ärger')
    expect((await titel({ sortierung: 'genre', richtung: 'ab' })).at(-1)).toBe('Ärger')
  })

  it('findet „Straße“ mit dem Suchbegriff „STRASSE“', async () => {
    await api.legeBuchAn({ titel: 'Die Straße', autor: 'X' })
    expect((await api.ladeBuecherSeite({ suchbegriff: 'STRASSE' })).gesamt).toBe(1)
  })
})
