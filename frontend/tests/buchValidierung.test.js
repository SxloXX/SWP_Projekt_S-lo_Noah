import { describe, expect, it } from 'vitest'
import { isbnGueltig, pruefeBuch } from '../src/utils/buchValidierung'

const GUELTIG = {
  titel: 'Momo',
  autor: 'Michael Ende',
  isbn: '',
  erscheinungsjahr: null,
  genre: '',
}
const pruefe = (werte) => pruefeBuch({ ...GUELTIG, ...werte }, 2026)

describe('isbnGueltig', () => {
  it.each([
    '978-3-16-148410-0',
    '9783161484100',
    '3161484100',
    '3-16-148410-X',
    '316148410x',
  ])('erlaubt %s', (isbn) => {
    expect(isbnGueltig(isbn)).toBe(true)
  })

  it.each([
    '123',
    'abc',
    '978-3-16-148410',
    '978--3161484100',
    '-3161484100',
    '978316148410X',
    '31614 84100',
  ])('lehnt %s ab', (isbn) => {
    expect(isbnGueltig(isbn)).toBe(false)
  })
})

describe('pruefeBuch', () => {
  it('braucht nur Titel und Autor:in', () => {
    expect(pruefe({})).toEqual({})
  })

  it('meldet fehlende Pflichtfelder, auch bei reinen Leerzeichen', () => {
    expect(Object.keys(pruefe({ titel: '   ', autor: '' }))).toEqual(['titel', 'autor'])
  })

  it('begrenzt die Textlängen', () => {
    expect(pruefe({ titel: 'a'.repeat(200), genre: 'a'.repeat(50) })).toEqual({})
    const zuLang = pruefe({ titel: 'a'.repeat(201), genre: 'a'.repeat(51) })
    expect(Object.keys(zuLang)).toEqual(['titel', 'genre'])
  })

  it.each([0, 1924, 2026, '', null])('erlaubt das Jahr %s', (jahr) => {
    expect(pruefe({ erscheinungsjahr: jahr })).toEqual({})
  })

  it.each([-1, 2027, 1999.5])('lehnt das Jahr %s ab', (jahr) => {
    expect(pruefe({ erscheinungsjahr: jahr }).erscheinungsjahr).toContain(
      'zwischen 0 und 2026',
    )
  })
})
