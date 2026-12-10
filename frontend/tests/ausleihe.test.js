import { describe, expect, it } from 'vitest'
import {
  ausleihStatus,
  formatiereDatum,
  heuteIso,
  istOffen,
  plusTage,
} from '../src/utils/ausleihe'

describe('plusTage', () => {
  it.each([
    ['2026-12-10', 28, '2027-01-07'],
    ['2028-02-28', 1, '2028-02-29'],
    ['2027-02-28', 1, '2027-03-01'],
    // Über die Zeitumstellung hinweg darf kein Tag verloren gehen.
    ['2026-03-28', 2, '2026-03-30'],
    ['2026-10-24', 2, '2026-10-26'],
  ])('%s plus %i Tage ist %s', (start, tage, ergebnis) => {
    expect(plusTage(start, tage)).toBe(ergebnis)
  })
})

describe('ausleihStatus', () => {
  const offen = { rueckgabe_am: '2026-12-10', zurueckgegeben_am: null }

  it('ist am letzten Tag der Frist noch aktiv', () => {
    expect(ausleihStatus(offen, '2026-12-10')).toBe('aktiv')
  })

  it('ist einen Tag danach überfällig', () => {
    expect(ausleihStatus(offen, '2026-12-11')).toBe('ueberfaellig')
  })

  it('ist nach der Rückgabe zurückgegeben, auch wenn sie zu spät kam', () => {
    const zurueck = { ...offen, zurueckgegeben_am: '2026-12-20' }
    expect(ausleihStatus(zurueck, '2026-12-21')).toBe('zurueckgegeben')
    expect(istOffen(zurueck)).toBe(false)
  })

  it('nimmt ohne Angabe das heutige Datum', () => {
    expect(heuteIso()).toBe('2026-12-10')
    expect(ausleihStatus({ ...offen, rueckgabe_am: '2026-12-09' })).toBe('ueberfaellig')
  })
})

it('formatiereDatum zeigt TT.MM.JJJJ und ohne Datum einen Strich', () => {
  expect(formatiereDatum('2026-01-07')).toBe('07.01.2026')
  expect(formatiereDatum(null)).toBe('–')
})
