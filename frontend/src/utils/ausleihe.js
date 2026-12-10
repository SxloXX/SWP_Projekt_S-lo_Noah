/**
 * Hilfsfunktionen rund um Ausleihen (Detailansicht und Ausleihen-Übersicht).
 * Datumswerte kommen laut API-Vertrag als ISO-String `YYYY-MM-DD`.
 */

/** Heutiges Datum als `YYYY-MM-DD` in lokaler Zeit. */
export function heuteIso() {
  const jetzt = new Date()
  const monat = String(jetzt.getMonth() + 1).padStart(2, '0')
  const tag = String(jetzt.getDate()).padStart(2, '0')
  return `${jetzt.getFullYear()}-${monat}-${tag}`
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
