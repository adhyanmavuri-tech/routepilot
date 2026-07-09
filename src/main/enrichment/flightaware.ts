import type { LiveProvider } from './types'
import type { LiveFlightInfo } from '../../shared/types'

// FlightAware AeroAPI's "Get flights with a specific origin and destination" endpoint — verified
// against FlightAware's public docs (flightaware.com/aeroapi/portal/documentation) without a live
// key. Confirmed: path is /airports/{id}/flights/to/{dest_id} with ICAO codes as path params
// (not /flights/search, which only covers currently-airborne aircraft and would miss most routes
// most of the time). The exact response field names below are inferred from AeroAPI's general
// flight-object conventions and were NOT visible in the docs UI (its response schema section
// wouldn't scroll into view) — still best-effort. If this throws a schema-shaped error rather than
// an auth/quota one, the field names here are the first thing to check against a real account.
const BASE_URL = 'https://aeroapi.flightaware.com/aeroapi'

interface AeroApiFlight {
  ident?: string
  operator?: string
  aircraft_type?: string
  registration?: string
  origin?: { code_icao?: string }
  destination?: { code_icao?: string }
}

export const flightAwareProvider: LiveProvider = {
  async fetchRouteFlights(sourceIcao, destIcao, apiKey) {
    const url = `${BASE_URL}/airports/${sourceIcao}/flights/to/${destIcao}?type=Airline`

    const res = await fetch(url, {
      headers: { 'x-apikey': apiKey }
    })

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`FlightAware request failed: ${res.status} ${res.statusText} ${body.slice(0, 200)}`)
    }

    const data = (await res.json()) as { flights?: AeroApiFlight[] }
    const flights = data.flights ?? []

    const results: LiveFlightInfo[] = []
    for (const flight of flights) {
      if (!flight.aircraft_type) continue
      results.push({
        airlineName: flight.operator ?? 'Unknown operator',
        aircraftLabel: flight.aircraft_type,
        flightNumber: flight.ident,
        registration: flight.registration
      })
    }
    return results
  }
}
