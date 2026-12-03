/**
 * Prüfregeln für das Buch-Formular – dieselben wie im Backend
 * (`backend/api/buchdaten.py`, API-Vertrag Abschnitt 2 „Buch“).
 * Das Frontend prüft vorab, damit Fehler sofort am Feld erscheinen;
 * das Backend prüft trotzdem noch einmal.
 */

export const MAX_LAENGE = { titel: 200, autor: 200, isbn: 17, genre: 50 }

/** ISBN-10 oder ISBN-13, Bindestriche erlaubt, ISBN-10 darf auf X enden. */
export function isbnGueltig(isbn) {
  if (!/^[0-9]+(?:-[0-9]+)*(?:-?[Xx])?$/.test(isbn)) return false
  return /^(?:[0-9]{9}[0-9Xx]|[0-9]{13})$/.test(isbn.replace(/-/g, ''))
}

/**
 * Prüft die Formularwerte und liefert ein Objekt { feld: meldung }.
 * Ein leeres Objekt heißt: alles in Ordnung.
 */
export function pruefeBuch(formular, aktuellesJahr = new Date().getFullYear()) {
  const fehler = {}
  const text = (wert) => (typeof wert === 'string' ? wert.trim() : '')

  for (const feld of ['titel', 'autor']) {
    const wert = text(formular[feld])
    if (!wert) fehler[feld] = 'Pflichtfeld – bitte ausfüllen.'
    else if (wert.length > MAX_LAENGE[feld]) {
      fehler[feld] = `Höchstens ${MAX_LAENGE[feld]} Zeichen.`
    }
  }

  const genre = text(formular.genre)
  if (genre.length > MAX_LAENGE.genre) {
    fehler.genre = `Höchstens ${MAX_LAENGE.genre} Zeichen.`
  }

  const isbn = text(formular.isbn)
  if (isbn && (isbn.length > MAX_LAENGE.isbn || !isbnGueltig(isbn))) {
    fehler.isbn = 'Bitte eine ISBN-10 oder ISBN-13 eingeben, z. B. 978-3-16-148410-0.'
  }

  const jahr = formular.erscheinungsjahr
  if (jahr !== null && jahr !== undefined && jahr !== '') {
    if (!Number.isInteger(jahr) || jahr < 0 || jahr > aktuellesJahr) {
      fehler.erscheinungsjahr = `Bitte ein Jahr zwischen 0 und ${aktuellesJahr} eingeben.`
    }
  }

  return fehler
}
