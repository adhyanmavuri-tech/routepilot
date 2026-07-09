import { getAirport, loadDataset, type RawRoute } from './dataset'
import { listOwnedIcaoTypes } from './aircraft'
import { getOwnedSceneryIcaos } from './scenery-scan'
import type { RouteDetail, RouteFilters, RouteSummary } from '../shared/types'

function toSummary(route: RawRoute, ownedTypes: string[], ownedSceneryIcaos: Set<string>): RouteSummary | null {
  const source = getAirport(route.sourceIcao)
  const dest = getAirport(route.destIcao)
  if (!source || !dest) return null

  const matchesOwnedAircraft = ownedTypes.length > 0 && route.equipment.some((t) => ownedTypes.includes(t))

  return {
    id: route.id,
    airlineName: route.airlineName,
    sourceIcao: route.sourceIcao,
    sourceCity: source.city,
    sourceCountry: source.country,
    destIcao: route.destIcao,
    destCity: dest.city,
    destCountry: dest.country,
    destContinent: dest.continent,
    distanceNm: route.distanceNm,
    equipment: route.equipment,
    matchesOwnedAircraft,
    hasDestScenery: ownedSceneryIcaos.has(route.destIcao)
  }
}

export function queryRoutes(filters: RouteFilters): RouteSummary[] {
  const { routes } = loadDataset()
  const ownedTypes = listOwnedIcaoTypes()
  const ownedSceneryIcaos = getOwnedSceneryIcaos()
  const results: RouteSummary[] = []

  for (const route of routes) {
    if (filters.minDistanceNm != null && route.distanceNm < filters.minDistanceNm) continue
    if (filters.maxDistanceNm != null && route.distanceNm > filters.maxDistanceNm) continue

    const summary = toSummary(route, ownedTypes, ownedSceneryIcaos)
    if (!summary) continue
    if (filters.continent && summary.destContinent !== filters.continent) continue
    if (filters.onlyOwnedAircraft && !summary.matchesOwnedAircraft) continue
    if (filters.aircraftIcaoType && !summary.equipment.includes(filters.aircraftIcaoType)) continue
    if (filters.onlyOwnedScenery && !summary.hasDestScenery) continue

    results.push(summary)
  }

  results.sort((a, b) => a.distanceNm - b.distanceNm)
  return results.slice(0, 200)
}

export function getRouteDetail(id: number): RouteDetail | null {
  const { routes } = loadDataset()
  const route = routes.find((r) => r.id === id)
  if (!route) return null

  const ownedTypes = listOwnedIcaoTypes()
  const ownedSceneryIcaos = getOwnedSceneryIcaos()
  const summary = toSummary(route, ownedTypes, ownedSceneryIcaos)
  if (!summary) return null

  const sourceAirport = getAirport(route.sourceIcao)
  const destAirport = getAirport(route.destIcao)
  if (!sourceAirport || !destAirport) return null

  return { ...summary, sourceAirport, destAirport }
}

export function listContinents(): string[] {
  const { airports } = loadDataset()
  const continents = new Set<string>()
  for (const airport of airports) {
    if (airport.continent) continents.add(airport.continent)
  }
  return Array.from(continents).sort()
}
