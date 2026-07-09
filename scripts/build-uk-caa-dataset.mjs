import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'csv-parse/sync'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '../data')
const CACHE_DIR = path.join(DATA_DIR, 'uk-caa')
const OUT_PATH = path.join(DATA_DIR, 'uk-caa-ontime.json')
const DATASET_PATH = path.join(DATA_DIR, 'dataset.json')

// UK CAA reports the "reporting_airport" as a free-text display name, not an ICAO code. This is a
// small, fixed list (confirmed against the actual 2025 annual file), so it's hand-mapped once here.
const UK_AIRPORT_TO_ICAO = {
  ABERDEEN: 'EGPD',
  'BELFAST CITY (GEORGE BEST)': 'EGAC',
  'BELFAST INTERNATIONAL': 'EGAA',
  BIRMINGHAM: 'EGBB',
  BOURNEMOUTH: 'EGHH',
  BRISTOL: 'EGGD',
  'CARDIFF WALES': 'EGFF',
  'EAST MIDLANDS INTERNATIONAL': 'EGNX',
  EDINBURGH: 'EGPH',
  EXETER: 'EGTE',
  GATWICK: 'EGKK',
  GLASGOW: 'EGPF',
  HEATHROW: 'EGLL',
  'ISLE OF MAN': 'EGNS',
  JERSEY: 'EGJJ',
  'LEEDS BRADFORD': 'EGNM',
  'LIVERPOOL (JOHN LENNON)': 'EGGP',
  'LONDON CITY': 'EGLC',
  LUTON: 'EGGW',
  MANCHESTER: 'EGCC',
  NEWCASTLE: 'EGNT',
  SOUTHAMPTON: 'EGHI',
  SOUTHEND: 'EGMC',
  STANSTED: 'EGSS',
  'TEESSIDE INTERNATIONAL AIRPORT': 'EGNV',
  GUERNSEY: 'EGJB',
  INVERNESS: 'EGPE',
  PRESTWICK: 'EGPK',
  NORWICH: 'EGSH',
  DONCASTER: 'EGCN',
  'LONDON HEATHROW': 'EGLL',
  'LONDON GATWICK': 'EGKK',
  'LONDON STANSTED': 'EGSS',
  'LONDON LUTON': 'EGGW'
}

// A handful of country-name mismatches between OpenFlights (English long-form) and the CAA file
// (also English, but occasionally styled differently).
const COUNTRY_ALIASES = {
  'UNITED STATES': 'UNITED STATES',
  USA: 'UNITED STATES',
  'U.S.A.': 'UNITED STATES',
  'KOREA, REPUBLIC OF': 'SOUTH KOREA',
  'RUSSIAN FEDERATION': 'RUSSIA',
  "CÔTE D'IVOIRE": 'IVORY COAST'
}

function normalizeCountry(name) {
  const upper = name.toUpperCase().trim()
  return COUNTRY_ALIASES[upper] ?? upper
}

function normalizeCityName(name) {
  return name
    .toUpperCase()
    .replace(/\([^)]*\)/g, '') // strip parenthetical qualifiers, e.g. "PARIS (CHARLES DE GAULLE)"
    .replace(/\b(INTERNATIONAL|INTL|AIRPORT|INT'L)\b/g, '')
    .replace(/[^A-Z]/g, '')
    .trim()
}

async function fetchCsv(url, cacheName) {
  const cachePath = path.join(CACHE_DIR, cacheName)
  if (fs.existsSync(cachePath)) {
    console.log(`Using cached ${cacheName}`)
    return fs.readFileSync(cachePath, 'utf-8')
  }
  console.log(`Downloading ${cacheName} from ${url}`)
  const res = await fetch(url, { headers: { 'User-Agent': 'msfs-route-finder-dev/0.1' } })
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`)
  const text = await res.text()
  fs.mkdirSync(CACHE_DIR, { recursive: true })
  fs.writeFileSync(cachePath, text)
  return text
}

function buildAirportLookup(airports) {
  // country (normalized) -> list of { icao, iata, normalizedCity, normalizedName }
  const byCountry = new Map()
  for (const airport of airports) {
    const country = normalizeCountry(airport.country)
    const entry = {
      icao: airport.icao,
      iata: airport.iata,
      normalizedCity: normalizeCityName(airport.city),
      normalizedName: normalizeCityName(airport.name)
    }
    if (!byCountry.has(country)) byCountry.set(country, [])
    byCountry.get(country).push(entry)
  }
  return byCountry
}

// UK CAA destination names look like "NEW YORK (JF KENNEDY)" or plain "SYDNEY". Multiple real
// airports can share a city name (JFK/Newark/LaGuardia are all "New York"; Sydney has a small GA
// field alongside Kingsford Smith), so picking the wrong one silently merges unrelated data. This
// disambiguates using the parenthetical qualifier against the airport name when present, and
// otherwise prefers airports with an IATA code (i.e. actual commercial airports) over small fields.
function matchDestination(name, country, byCountry) {
  const candidates = byCountry.get(normalizeCountry(country))
  if (!candidates) return null

  const qualifierMatch = name.match(/\(([^)]*)\)/)
  const mainName = name.replace(/\([^)]*\)/g, '').trim()
  const target = normalizeCityName(mainName)
  if (!target) return null

  let matches = candidates.filter((c) => c.normalizedCity === target)
  if (matches.length === 0) {
    matches = candidates.filter((c) => c.normalizedCity.includes(target) || target.includes(c.normalizedCity))
  }
  if (matches.length === 0) return null

  // Drop obvious minor facilities (heliports, etc.) when there's a real airport also in the running,
  // so they don't manufacture false ambiguity against the actual commercial airport for that city.
  if (matches.length > 1) {
    const majorOnly = matches.filter((c) => !/HELIPORT|HELIPAD/.test(c.normalizedName))
    if (majorOnly.length > 0) matches = majorOnly
  }

  if (matches.length === 1) return matches[0].icao

  if (qualifierMatch) {
    const qualifier = normalizeCityName(qualifierMatch[1])
    const byQualifier = matches.find(
      (c) => c.normalizedName.includes(qualifier) || qualifier.includes(c.normalizedName)
    )
    if (byQualifier) return byQualifier.icao
  }

  // Multiple same-city airports and no qualifier resolved it (e.g. "JF KENNEDY" is an initialism,
  // not a substring of "John F Kennedy" — it won't match here). Rather than guess and silently
  // merge unrelated airports' data together, only auto-resolve when exactly one candidate has an
  // IATA code (i.e. is an actual commercial airport, unlike small GA fields sharing the city name);
  // otherwise skip the row so it doesn't pollute a wrong entry.
  const withIata = matches.filter((c) => c.iata)
  if (withIata.length === 1) return withIata[0].icao

  return null
}

async function main() {
  const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf-8'))
  const byCountry = buildAirportLookup(dataset.airports)

  const csvText = await fetchCsv(
    'https://www.caa.co.uk/Documents/Download/24022/3d82eddc-84f7-4692-bc12-a9ab96562d04/1714',
    '2025-annual.csv'
  )
  const rows = parse(csvText, { columns: true, skip_empty_lines: true, bom: true })
  console.log(`Parsed ${rows.length} rows from UK CAA 2025 annual file`)

  // Aggregate across airlines/scheduled+charter for each (reporting airport, destination) pair.
  const aggregates = new Map()
  let matchedDestinations = 0
  let unmatchedAirports = new Set()

  for (const row of rows) {
    const ukIcao = UK_AIRPORT_TO_ICAO[row.reporting_airport?.toUpperCase().trim()]
    if (!ukIcao) {
      unmatchedAirports.add(row.reporting_airport)
      continue
    }
    const destIcao = matchDestination(row.origin_destination, row.origin_destination_country, byCountry)
    if (!destIcao || destIcao === ukIcao) continue

    const flights = Number(row.number_flights_matched) || 0
    if (flights === 0) continue

    const onTimePercent =
      (Number(row.flights_more_than_15_minutes_early_percent) || 0) +
      (Number(row.flights_15_minutes_early_to_1_minute_early_percent) || 0) +
      (Number(row.flights_0_to_15_minutes_late_percent) || 0)
    const avgDelayMins = Number(row.average_delay_mins) || 0
    const cancelledPercent = Number(row.flights_cancelled_percent) || 0

    const key = [ukIcao, destIcao].sort().join('-')
    if (!aggregates.has(key)) {
      aggregates.set(key, { flights: 0, onTimeWeighted: 0, delayWeighted: 0, cancelledWeighted: 0 })
    }
    const agg = aggregates.get(key)
    agg.flights += flights
    agg.onTimeWeighted += onTimePercent * flights
    agg.delayWeighted += avgDelayMins * flights
    agg.cancelledWeighted += cancelledPercent * flights
    matchedDestinations++
  }

  const result = {}
  for (const [key, agg] of aggregates) {
    result[key] = {
      flightsMatched: agg.flights,
      onTimePercent: Math.round((agg.onTimeWeighted / agg.flights) * 10) / 10,
      averageDelayMins: Math.round((agg.delayWeighted / agg.flights) * 10) / 10,
      cancelledPercent: Math.round((agg.cancelledWeighted / agg.flights) * 10) / 10
    }
  }

  fs.writeFileSync(OUT_PATH, JSON.stringify(result))
  console.log(`Matched ${matchedDestinations} row(s) into ${aggregates.size} route pair(s)`)
  console.log(`Unmatched reporting airport names (add to UK_AIRPORT_TO_ICAO if needed):`, [...unmatchedAirports])
  console.log(`Wrote ${OUT_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
