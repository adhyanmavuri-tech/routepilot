import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'csv-parse/sync'
import { equipmentToIcaoTypes } from './iata-icao-aircraft.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '../data')
const OUT_PATH = path.join(DATA_DIR, 'dataset.json')

const SOURCES = {
  airports: 'https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat',
  airlines: 'https://raw.githubusercontent.com/jpatokal/openflights/master/data/airlines.dat',
  routes: 'https://raw.githubusercontent.com/jpatokal/openflights/master/data/routes.dat',
  ourairports: 'https://davidmegginson.github.io/ourairports-data/airports.csv'
}

const EARTH_RADIUS_NM = 3440.065

function haversineNm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return EARTH_RADIUS_NM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

async function fetchText(url, cacheName) {
  const cachePath = path.join(DATA_DIR, cacheName)
  if (fs.existsSync(cachePath)) {
    console.log(`Using cached ${cacheName}`)
    return fs.readFileSync(cachePath, 'utf-8')
  }
  console.log(`Downloading ${cacheName} from ${url}`)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`)
  const text = await res.text()
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(cachePath, text)
  return text
}

function parseOpenFlightsCsv(text) {
  return parse(text, {
    columns: false,
    relax_column_count: true,
    skip_empty_lines: true
  })
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true })

  const [airportsRaw, airlinesRaw, routesRaw, ourAirportsRaw] = await Promise.all([
    fetchText(SOURCES.airports, 'airports.dat'),
    fetchText(SOURCES.airlines, 'airlines.dat'),
    fetchText(SOURCES.routes, 'routes.dat'),
    fetchText(SOURCES.ourairports, 'ourairports.csv')
  ])

  // --- Continent lookup from OurAirports, keyed by ICAO ident ---
  const ourAirportsRows = parse(ourAirportsRaw, { columns: true, skip_empty_lines: true })
  const continentByIcao = new Map()
  for (const row of ourAirportsRows) {
    if (row.ident) continentByIcao.set(row.ident, row.continent || null)
  }

  // --- Airports (OpenFlights airports.dat, no header) ---
  // Columns: Airport ID, Name, City, Country, IATA, ICAO, Lat, Lon, Alt, Timezone, DST, Tz, Type, Source
  const airportRows = parseOpenFlightsCsv(airportsRaw)
  const airportsById = new Map() // keyed by OpenFlights numeric id, used to join routes below
  const airportsByIcao = new Map() // deduped, used for the final bundled dataset
  for (const row of airportRows) {
    const [id, name, city, country, iata, icao, lat, lon] = row
    if (!icao || icao === '\\N' || icao.length !== 4) continue
    const latNum = Number(lat)
    const lonNum = Number(lon)
    if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) continue
    const record = {
      icao,
      iata: iata && iata !== '\\N' ? iata : null,
      name,
      city: city || 'Unknown',
      country: country || 'Unknown',
      continent: continentByIcao.get(icao) ?? null,
      lat: latNum,
      lon: lonNum
    }
    airportsById.set(id, record)
    if (!airportsByIcao.has(icao)) airportsByIcao.set(icao, record)
  }
  const validAirports = Array.from(airportsByIcao.values())
  console.log(`Loaded ${validAirports.length} airports`)

  // --- Airlines (OpenFlights airlines.dat, no header) ---
  // Columns: Airline ID, Name, Alias, IATA, ICAO, Callsign, Country, Active
  const airlineRows = parseOpenFlightsCsv(airlinesRaw)
  const airlineNameById = new Map()
  for (const row of airlineRows) {
    const [id, name] = row
    if (name && name !== '\\N') airlineNameById.set(id, name)
  }

  // --- Routes (OpenFlights routes.dat, no header) ---
  // Columns: Airline, Airline ID, Source airport, Source airport ID, Dest airport, Dest airport ID,
  // Codeshare, Stops, Equipment
  const routeRows = parseOpenFlightsCsv(routesRaw)
  const routes = []
  for (const row of routeRows) {
    const [airlineCode, airlineId, , sourceId, , destId, , stops, equipment] = row
    if (stops !== '0') continue // direct flights only for v1
    const source = airportsById.get(sourceId)
    const dest = airportsById.get(destId)
    if (!source || !dest || !equipment || equipment === '\\N') continue

    const icaoTypes = equipmentToIcaoTypes(equipment)
    if (icaoTypes.length === 0) continue

    routes.push({
      id: routes.length + 1,
      airlineName: airlineNameById.get(airlineId) ?? airlineCode ?? 'Unknown',
      sourceIcao: source.icao,
      destIcao: dest.icao,
      equipment: icaoTypes,
      distanceNm: haversineNm(source.lat, source.lon, dest.lat, dest.lon)
    })
  }
  console.log(`Loaded ${routes.length} direct routes`)

  // --- Write bundled JSON dataset ---
  fs.writeFileSync(OUT_PATH, JSON.stringify({ airports: validAirports, routes }))
  console.log(`Wrote dataset to ${OUT_PATH}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
