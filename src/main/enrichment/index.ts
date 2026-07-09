import { aeroDataBoxProvider } from './aerodatabox'
import { flightAwareProvider } from './flightaware'
import type { LiveProvider } from './types'
import { getSettings } from '../settings'
import type { LiveEnrichmentResult, LiveProviderId } from '../../shared/types'

const PROVIDERS: Partial<Record<LiveProviderId, LiveProvider>> = {
  aerodatabox: aeroDataBoxProvider,
  flightaware: flightAwareProvider
}

export async function getLiveEnrichment(
  sourceIcao: string,
  destIcao: string
): Promise<LiveEnrichmentResult | null> {
  const settings = getSettings()
  if (settings.liveProvider === 'none' || !settings.apiKey) return null

  const provider = PROVIDERS[settings.liveProvider]
  if (!provider) return null

  try {
    const flights = await provider.fetchRouteFlights(sourceIcao, destIcao, settings.apiKey)
    return { provider: settings.liveProvider, flights }
  } catch (err) {
    return {
      provider: settings.liveProvider,
      flights: [],
      error: err instanceof Error ? err.message : String(err)
    }
  }
}
