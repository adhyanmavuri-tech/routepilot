export interface Aircraft {
  id: number
  nickname: string
  product: string | null
  icaoType: string
  createdAt: string
}

export interface NewAircraft {
  nickname: string
  product: string | null
  icaoType: string
}

export interface Airport {
  icao: string
  iata: string | null
  name: string
  city: string
  country: string
  continent: string | null
  lat: number
  lon: number
}

export interface RouteSummary {
  id: number
  airlineName: string
  sourceIcao: string
  sourceCity: string
  sourceCountry: string
  destIcao: string
  destCity: string
  destCountry: string
  destContinent: string | null
  distanceNm: number
  equipment: string[]
  matchesOwnedAircraft: boolean
  hasDestScenery: boolean
}

export interface RouteDetail extends RouteSummary {
  sourceAirport: Airport
  destAirport: Airport
}

export interface RouteFilters {
  minDistanceNm?: number
  maxDistanceNm?: number
  continent?: string
  onlyOwnedAircraft?: boolean
  aircraftIcaoType?: string
  onlyOwnedScenery?: boolean
}

export interface AircraftPhoto {
  imageUrl: string
  attributionUrl: string
  photographer: string
}

export interface AtisInfo {
  text: string
  spoken: string
  metar: string
  runway: string
}

export type LiveProviderId = 'none' | 'aerodatabox' | 'flightaware'

export interface AppSettings {
  liveProvider: LiveProviderId
  apiKey: string
  communityFolderPath: string
  addonLinkerFolderPath: string
  onboardingComplete: boolean
}

export interface InstalledPackage {
  folderName: string
  title: string
  contentType: string | null
  manufacturer: string | null
  source: 'community' | 'addon-linker'
  enabled: boolean
  guessedIcao: string | null
}

export interface LivePosition {
  lat: number
  lon: number
  altitudeFeet: number
  groundSpeedKt: number
  verticalSpeedFpm: number
  reportedAtUtc: string
}

export interface LiveFlightInfo {
  airlineName: string
  aircraftLabel: string
  flightNumber?: string
  gate?: string
  position?: LivePosition
  registration?: string
}

export interface LiveEnrichmentResult {
  provider: LiveProviderId
  flights: LiveFlightInfo[]
  error?: string
}

export interface SimConnectStatus {
  connected: boolean
  aircraftTitle: string | null
  lat: number | null
  lon: number | null
  onGround: boolean | null
  altitudeFeet: number | null
  groundSpeedKt: number | null
  nearestIcao: string | null
}

export interface LogbookEntry {
  id: number
  sourceIcao: string
  destIcao: string
  aircraftTitle: string
  departureTimeUtc: string
  arrivalTimeUtc: string
  auto: boolean
  notes: string | null
}

export interface OnTimeStats {
  flightsMatched: number
  onTimePercent: number
  averageDelayMins: number
  cancelledPercent: number
}

export interface NewLogbookEntry {
  sourceIcao: string
  destIcao: string
  aircraftTitle: string
  departureTimeUtc: string
  arrivalTimeUtc: string
  auto: boolean
  notes: string | null
}
