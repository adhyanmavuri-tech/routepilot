import type { LiveFlightInfo } from '../../shared/types'

export interface LiveProvider {
  fetchRouteFlights(sourceIcao: string, destIcao: string, apiKey: string): Promise<LiveFlightInfo[]>
}
