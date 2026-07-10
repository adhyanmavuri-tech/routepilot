import { findAirlineInfo } from './airline-info'

// SimBrief's dispatch page accepts prefill values as query params and picks them up once the user
// (already logged into their own SimBrief account in their browser) lands on the page — verified
// live against https://dispatch.simbrief.com/options/custom. All params are optional, so unresolved
// ones (e.g. an airline we don't recognize) are simply omitted rather than guessed.
export interface SimBriefExportParams {
  origIcao: string
  destIcao: string
  icaoType: string | null
  airlineName?: string
  flightNumber?: string
}

export function buildSimBriefUrl(params: SimBriefExportParams): string {
  const query = new URLSearchParams()
  query.set('orig', params.origIcao)
  query.set('dest', params.destIcao)
  if (params.icaoType) query.set('type', params.icaoType)

  if (params.airlineName) {
    const info = findAirlineInfo(params.airlineName)
    if (info) {
      query.set('airline', info.icaoCode)
      const num = params.flightNumber?.replace(/[^0-9]/g, '')
      if (num) query.set('fltnum', num)
    }
  }

  return `https://dispatch.simbrief.com/options/custom?${query.toString()}`
}
