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
  hasSourceScenery: boolean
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
  sourceQuery?: string
  destQuery?: string
}

export interface AtisInfo {
  text: string
  spoken: string
  metar: string
  runway: string
}

export interface AircraftPhoto {
  imageUrl: string
  attributionUrl: string
  photographer: string
  source: 'planespotters' | 'wikimedia-commons'
}

export type LiveProviderId = 'none' | 'aerodatabox' | 'flightaware'

export interface AppSettings {
  liveProvider: LiveProviderId
  apiKey: string
  communityFolderPath: string
  addonLinkerAircraftFolderPath: string
  addonLinkerSceneryFolderPath: string
  orbxLibraryFolderPath: string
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
  detectedIcaoTypes: string[]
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

export interface ApiQuotaInfo {
  provider: LiveProviderId
  limit: number
  remaining: number
  updatedAt: string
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

export interface ScheduledFlight {
  id: number
  sourceIcao: string
  destIcao: string
  aircraftTitle: string
  scheduledDateUtc: string
  notes: string | null
  completed: boolean
  routeId: number | null
}

export interface NewScheduledFlight {
  sourceIcao: string
  destIcao: string
  aircraftTitle: string
  scheduledDateUtc: string
  notes: string | null
  completed: boolean
  routeId: number | null
}
