import type { LiveProvider } from './types'
import type { LiveFlightInfo } from '../../shared/types'
import { setApiQuota } from '../api-quota'

// AeroDataBox's "Flight Schedules by Airport" endpoint, accessed via RapidAPI. Free Basic tier is
// 600 units/month, and the query window is capped at 12 hours by the API. This looks up scheduled
// departures from the source airport, then keeps only the ones landing at the destination airport.
// Verified against a live free-tier key: with withLeg=true, the counterpart airport for a departure
// comes back under `arrival.airport.icao` (not `movement`, despite what withLeg's own doc text implies).
// Gate (`departure.gate`) and live position (`location.lat/lon/altitude/groundSpeed/vsiFpm`) are both
// confirmed real fields on this endpoint too, subject to per-flight availability (gate is often unset
// pre-departure; location only populates for currently-airborne flights).
//
// withCodeshared=true means a single physical flight can come back as multiple entries — e.g. a real
// Saudia-operated 777 to JFK also appeared as "Delta Air Lines · DL 7325" with the identical aircraft
// registration, since Delta sells seats on it under its own flight number. Verified live: the entry
// actually operating the aircraft is marked `codeshareStatus: "IsOperator"`; every marketing-only
// duplicate is `"IsCodeshared"`. Keeping only non-"IsCodeshared" entries avoids double-counting one
// real flight as if two different airlines each flew their own aircraft on the route.
const HOST = 'aerodatabox.p.rapidapi.com'

interface AeroDataBoxFlight {
  number?: string
  aircraft?: { model?: string; reg?: string }
  airline?: { name?: string }
  departure?: { gate?: string }
  arrival?: { airport?: { icao?: string } }
  codeshareStatus?: string
  location?: {
    lat?: number
    lon?: number
    altitude?: { feet?: number }
    groundSpeed?: { kt?: number }
    vsiFpm?: number
    reportedAtUtc?: string
  }
}

function formatLocal(date: Date): string {
  return date.toISOString().slice(0, 16)
}

export const aeroDataBoxProvider: LiveProvider = {
  async fetchRouteFlights(sourceIcao, destIcao, apiKey) {
    const now = new Date()
    const from = formatLocal(now)
    const to = formatLocal(new Date(now.getTime() + 11 * 60 * 60 * 1000))

    const url =
      `https://${HOST}/flights/airports/icao/${sourceIcao}/${from}/${to}` +
      '?direction=Departure&withLeg=true&withCancelled=false&withCodeshared=true&withCargo=false&withPrivate=false&withLocation=true'

    const res = await fetch(url, {
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': HOST
      }
    })

    // RapidAPI reports the monthly quota directly on every response (verified against a real free
    // key) — far more reliable than counting calls ourselves, since it stays correct even if quota
    // was used outside this app.
    const limitHeader = res.headers.get('x-ratelimit-api-units-limit')
    const remainingHeader = res.headers.get('x-ratelimit-api-units-remaining')
    if (limitHeader && remainingHeader) {
      setApiQuota('aerodatabox', Number(limitHeader), Number(remainingHeader))
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`AeroDataBox request failed: ${res.status} ${res.statusText} ${body.slice(0, 200)}`)
    }

    const data = (await res.json()) as AeroDataBoxFlight[] | { departures?: AeroDataBoxFlight[] }
    const flights = Array.isArray(data) ? data : (data.departures ?? [])

    const results: LiveFlightInfo[] = []
    for (const flight of flights) {
      if (flight.arrival?.airport?.icao !== destIcao) continue
      if (!flight.aircraft?.model || !flight.airline?.name) continue
      if (flight.codeshareStatus === 'IsCodeshared') continue

      const loc = flight.location
      const hasPosition = loc?.lat != null && loc?.lon != null

      results.push({
        airlineName: flight.airline.name,
        aircraftLabel: flight.aircraft.model,
        flightNumber: flight.number,
        gate: flight.departure?.gate,
        registration: flight.aircraft.reg,
        position: hasPosition
          ? {
              lat: loc!.lat!,
              lon: loc!.lon!,
              altitudeFeet: loc?.altitude?.feet ?? 0,
              groundSpeedKt: loc?.groundSpeed?.kt ?? 0,
              verticalSpeedFpm: loc?.vsiFpm ?? 0,
              reportedAtUtc: loc?.reportedAtUtc ?? ''
            }
          : undefined
      })
    }
    return results
  }
}
