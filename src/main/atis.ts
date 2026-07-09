import type { AtisInfo } from '../shared/types'

// atisgenerator.com (vATC Suite) — free, no API key required. Confirmed live: airport info includes
// current METAR plus a computed crosswind ("wind_diff") per runway, and the /atis endpoint turns a
// METAR + chosen runway into a properly formatted ATIS broadcast (text + phonetic spoken version).
const BASE_URL = 'https://atisgenerator.com/api/v1'

interface AirportInfoResponse {
  data?: {
    metar?: string
    runways?: { runway: string; wind_diff: number }[]
  }
}

interface AtisResponse {
  data?: {
    text?: string
    spoken?: string
  }
}

function pickBestRunway(runways: { runway: string; wind_diff: number }[]): string | null {
  if (runways.length === 0) return null
  return runways.reduce((best, r) => (r.wind_diff < best.wind_diff ? r : best)).runway
}

export async function getAtis(icao: string): Promise<AtisInfo | null> {
  try {
    const infoRes = await fetch(`${BASE_URL}/airports/${icao}`)
    if (!infoRes.ok) return null
    const info = (await infoRes.json()) as AirportInfoResponse
    const metar = info.data?.metar
    const runways = info.data?.runways ?? []
    if (!metar || runways.length === 0) return null

    const runway = pickBestRunway(runways)
    if (!runway) return null

    const atisRes = await fetch(`${BASE_URL}/airports/${icao}/atis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        icao,
        metar,
        ident: 'A',
        landing_runways: [runway],
        departing_runways: [runway],
        'output-type': 'atis'
      })
    })
    if (!atisRes.ok) return null
    const atis = (await atisRes.json()) as AtisResponse
    if (!atis.data?.text) return null

    return {
      text: atis.data.text,
      spoken: atis.data.spoken ?? atis.data.text,
      metar,
      runway
    }
  } catch {
    return null
  }
}
