/**
 * Hilfsfunktionen rund um Ausleihen (Detailansicht und Ausleihen-Übersicht).
 * Datumswerte kommen laut API-Vertrag als ISO-String `YYYY-MM-DD`.
 */

// Fristen aus dem API-Vertrag (Abschnitt 2). Verbindlich rechnet das Backend;
// hier nur für Anzeige, deaktivierte Knöpfe und den Mock-Modus.
export const LEIHFRIST_TAGE = 28
export const VERLAENGERUNG_TAGE = 14
export const MAX_VERLAENGERUNGEN = 2

function alsIso(datum) {
  const monat = String(datum.getMonth() + 1).padStart(2, '0')
  const tag = String(datum.getDate()).padStart(2, '0')
  return `${datum.getFullYear()}-${monat}-${tag}`
}

/** Heutiges Datum als `YYYY-MM-DD` in lokaler Zeit. */
export function heuteIso() {
  return alsIso(new Date())
}

/** Datum `YYYY-MM-DD` um Kalendertage verschieben. */
export function plusTage(iso, tage) {
  const [jahr, monat, tag] = iso.split('-').map(Number)
  return alsIso(new Date(jahr, monat - 1, tag + tage))
}

/** Offen = noch nicht zurückgegeben, auch wenn die Frist überschritten ist. */
export function istOffen(ausleihe) {
  return !ausleihe.zurueckgegeben_am
}

/**
 * Status einer Ausleihe:
 * - 'zurueckgegeben' wenn `zurueckgegeben_am` gesetzt ist
 * - 'ueberfaellig' wenn das Rückgabedatum vor heute liegt
 * - 'aktiv' sonst
 */
export function ausleihStatus(ausleihe, heute = heuteIso()) {
  if (!istOffen(ausleihe)) return 'zurueckgegeben'
  if (ausleihe.rueckgabe_am && ausleihe.rueckgabe_am < heute) return 'ueberfaellig'
  return 'aktiv'
}

export const AUSLEIH_STATUS_TEXT = {
  aktiv: 'Aktiv',
  ueberfaellig: 'Überfällig',
  zurueckgegeben: 'Zurückgegeben',
}

/** Datum `YYYY-MM-DD` als `TT.MM.JJJJ` anzeigen. */
export function formatiereDatum(iso) {
  if (!iso) return '–'
  const [jahr, monat, tag] = iso.split('-')
  return `${tag}.${monat}.${jahr}`
}
