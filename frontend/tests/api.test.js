import { describe, expect, it, vi } from 'vitest'
import {
  ladeAusleihen,
  ladeBuecherSeite,
  ladeGenres,
  leiheBuchAus,
  loescheBuch,
} from '../src/api/buecher'
import { istNichtGefunden, request } from '../src/api/client'
import { antwort, buch, fakeBackend } from './hilfen'

describe('request', () => {
  const fehlerVon = (status, daten) => {
    fakeBackend({ 'GET /api/x': () => antwort(status, daten) })
    return request('/x').catch((fehler) => fehler)
  }

  it('übernimmt Meldung und Feldfehler des Backends', async () => {
    const fehler = await fehlerVon(400, { fehler: 'Ungültig', felder: { isbn: 'falsch' } })
    expect(fehler).toMatchObject({
      message: 'Ungültig',
      status: 400,
      felder: { isbn: 'falsch' },
    })
  })

  it('erkennt 404 am Status, nicht am Text', async () => {
    expect(istNichtGefunden(await fehlerVon(404, { fehler: 'weg' }))).toBe(true)
    expect(istNichtGefunden(await fehlerVon(409, { fehler: 'nicht gefunden' }))).toBe(false)
  })

  it('nennt bei einem Serverfehler ohne JSON das Backend', async () => {
    vi.stubGlobal('fetch', async () => new Response('<html>', { status: 502 }))
    await expect(request('/x')).rejects.toThrow('Serverfehler (HTTP 502). Läuft das Backend?')
  })

  it('meldet Status 0, wenn der Server nicht erreichbar ist', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')))
    await expect(request('/x')).rejects.toMatchObject({ status: 0 })
  })
})

describe('Datenservice', () => {
  it('schickt Sortierung und Seite immer mit, leere Filter nicht', async () => {
    const aufrufe = fakeBackend({
      'GET /api/buecher': () =>
        antwort(200, { ergebnisse: [], gesamt: 0, seite: 1, pro_seite: 10 }),
    })
    const abfrage = {
      suchbegriff: 'Öl & Co',
      genre: 'Roman',
      sortierung: 'titel',
      richtung: 'ab',
    }
    await ladeBuecherSeite()
    await ladeBuecherSeite({ ...abfrage, seite: 2 })
    expect(aufrufe.map((aufruf) => aufruf.query)).toEqual([
      { sortierung: 'id', richtung: 'auf', seite: '1', pro_seite: '10' },
      { ...abfrage, seite: '2', pro_seite: '10' },
    ])
  })

  it('filtert Ausleihen auch mit aktiv=false', async () => {
    const aufrufe = fakeBackend({ 'GET /api/ausleihen': () => antwort(200, []) })
    await ladeAusleihen()
    await ladeAusleihen({ buch_id: 3, aktiv: false })
    expect(aufrufe.map((aufruf) => aufruf.query)).toEqual([
      {},
      { buch_id: '3', aktiv: 'false' },
    ])
  })

  it('liefert jedes Genre einmal, alphabetisch und ohne leere', async () => {
    const genres = ['Roman', '', 'Ökologie', 'Roman', null, 'Zeitung']
    fakeBackend({
      'GET /api/buecher': () => antwort(200, genres.map((genre, i) => buch(i, { genre }))),
    })
    expect(await ladeGenres()).toEqual(['Ökologie', 'Roman', 'Zeitung'])
  })

  it('schickt Ausleihen per POST und kommt mit 204 zurecht', async () => {
    const aufrufe = fakeBackend({
      'POST /api/ausleihen': () => antwort(201, { id: 1 }),
      'DELETE /api/buecher/1': () => antwort(204),
    })
    await leiheBuchAus({ buch_id: 1, mitglied_id: 2 })
    expect(aufrufe[0].daten).toEqual({ buch_id: 1, mitglied_id: 2 })
    expect(await loescheBuch(1)).toBeNull()
  })
})
