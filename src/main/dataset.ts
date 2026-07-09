import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import type { Airport } from '../shared/types'

export interface RawRoute {
  id: number
  airlineName: string
  sourceIcao: string
  destIcao: string
  equipment: string[]
  distanceNm: number
}

interface Dataset {
  airports: Airport[]
  routes: RawRoute[]
}

let dataset: Dataset | null = null
let airportByIcao: Map<string, Airport> | null = null

function resolveDatasetPath(): string {
  const devPath = path.join(__dirname, '../../data/dataset.json')
  const prodPath = path.join(process.resourcesPath, 'data/dataset.json')
  return app.isPackaged ? prodPath : devPath
}

export function loadDataset(): Dataset {
  if (!dataset) {
    const datasetPath = resolveDatasetPath()
    if (!fs.existsSync(datasetPath)) {
      throw new Error(`Bundled dataset not found at ${datasetPath}. Run "npm run seed" first.`)
    }
    dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf-8')) as Dataset
    airportByIcao = new Map(dataset.airports.map((a) => [a.icao, a]))
  }
  return dataset
}

export function getAirport(icao: string): Airport | undefined {
  loadDataset()
  return airportByIcao?.get(icao)
}

const EARTH_RADIUS_NM = 3440.065

function haversineNm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number): number => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return EARTH_RADIUS_NM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function findNearestAirport(lat: number, lon: number, maxDistanceNm = 5): Airport | null {
  const { airports } = loadDataset()
  let nearest: Airport | null = null
  let nearestDistance = Infinity

  for (const airport of airports) {
    const distance = haversineNm(lat, lon, airport.lat, airport.lon)
    if (distance < nearestDistance) {
      nearestDistance = distance
      nearest = airport
    }
  }

  return nearest && nearestDistance <= maxDistanceNm ? nearest : null
}
