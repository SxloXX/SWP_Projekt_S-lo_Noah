/**
 * Kleiner HTTP-Client für die Flask-API.
 *
 * Der Vite-Proxy leitet `/api` an http://localhost:5000 weiter. Deshalb
 * arbeiten alle Pfade hier mit dem Prefix `/api`.
 */

const BASIS_PFAD = '/api'

/**
 * Fehler aus der API. `status` ist der HTTP-Status (z. B. 404) oder 0,
 * wenn der Server gar nicht erreichbar war. Damit können Views z. B.
 * „nicht gefunden“ sicher von einem Serverfehler unterscheiden.
 * `felder` enthält bei einem 400 die Meldungen pro Feld aus dem
 * Backend-Fehlerformat { fehler, felder } (API-Vertrag, Abschnitt 5).
 */
export class ApiFehler extends Error {
  constructor(nachricht, status, felder = {}) {
    super(nachricht)
    this.name = 'ApiFehler'
    this.status = status
    this.felder = felder
  }
}

/** true, wenn der Fehler ein 404 „nicht gefunden“ ist. */
export function istNichtGefunden(fehler) {
  return fehler instanceof ApiFehler && fehler.status === 404
}

/**
 * Führt einen Request aus und liefert das JSON-Ergebnis.
 * Bei Fehlern wird ein ApiFehler mit der Meldung des Backends geworfen.
 */
export async function request(pfad, optionen = {}) {
  let antwort
  try {
    antwort = await fetch(`${BASIS_PFAD}${pfad}`, {
      ...optionen,
      headers: {
        'Content-Type': 'application/json',
        ...(optionen.headers ?? {}),
      },
    })
  } catch {
    throw new ApiFehler('Server nicht erreichbar. Läuft das Backend?', 0)
  }

  if (!antwort.ok) {
    let nachricht =
      antwort.status >= 500
        ? `Serverfehler (HTTP ${antwort.status}). Läuft das Backend?`
        : `HTTP ${antwort.status}`
    let felder = {}
    try {
      const daten = await antwort.json()
      if (daten?.fehler) nachricht = daten.fehler
      if (daten?.felder && typeof daten.felder === 'object') felder = daten.felder
    } catch {
      // Keine JSON-Fehlermeldung vorhanden – Statuscode reicht.
    }
    throw new ApiFehler(nachricht, antwort.status, felder)
  }

  return antwort.status === 204 ? null : antwort.json()
}
