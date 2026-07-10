export interface AirlineInfo {
  icaoCode: string
}

// ICAO airline codes for major carriers, used to prefill the "airline" field on SimBrief export.
// Matched by substring against whatever free-text airline name the data source (live provider or
// bundled route dataset) returns, so this only needs the distinctive part of the name.
const AIRLINES: Record<string, AirlineInfo> = {
  'american airlines': { icaoCode: 'AAL' },
  'delta air lines': { icaoCode: 'DAL' },
  delta: { icaoCode: 'DAL' },
  'united airlines': { icaoCode: 'UAL' },
  southwest: { icaoCode: 'SWA' },
  jetblue: { icaoCode: 'JBU' },
  'alaska airlines': { icaoCode: 'ASA' },
  spirit: { icaoCode: 'NKS' },
  frontier: { icaoCode: 'FFT' },
  'hawaiian airlines': { icaoCode: 'HAL' },
  'air canada': { icaoCode: 'ACA' },
  westjet: { icaoCode: 'WJA' },
  'british airways': { icaoCode: 'BAW' },
  'virgin atlantic': { icaoCode: 'VIR' },
  easyjet: { icaoCode: 'EZY' },
  ryanair: { icaoCode: 'RYR' },
  lufthansa: { icaoCode: 'DLH' },
  'air france': { icaoCode: 'AFR' },
  klm: { icaoCode: 'KLM' },
  iberia: { icaoCode: 'IBE' },
  swiss: { icaoCode: 'SWR' },
  turkish: { icaoCode: 'THY' },
  'norwegian air': { icaoCode: 'NAX' },
  'wizz air': { icaoCode: 'WZZ' },
  emirates: { icaoCode: 'UAE' },
  qatar: { icaoCode: 'QTR' },
  etihad: { icaoCode: 'ETD' },
  'singapore airlines': { icaoCode: 'SIA' },
  'cathay pacific': { icaoCode: 'CPA' },
  'all nippon': { icaoCode: 'ANA' },
  ana: { icaoCode: 'ANA' },
  'japan airlines': { icaoCode: 'JAL' },
  'korean air': { icaoCode: 'KAL' },
  asiana: { icaoCode: 'AAR' },
  'thai airways': { icaoCode: 'THA' },
  'china southern': { icaoCode: 'CSN' },
  'china eastern': { icaoCode: 'CES' },
  'air china': { icaoCode: 'CCA' },
  qantas: { icaoCode: 'QFA' },
  'virgin australia': { icaoCode: 'VOZ' },
  latam: { icaoCode: 'LAN' },
  aeromexico: { icaoCode: 'AMX' },
  aeroflot: { icaoCode: 'AFL' }
}

// Longest key first, so a specific name like "asiana" is checked before a short one like "ana" that
// happens to be a substring of it (also true of unrelated names, e.g. "Cubana de Aviación").
const AIRLINE_ENTRIES = Object.entries(AIRLINES).sort((a, b) => b[0].length - a[0].length)

export function findAirlineInfo(name: string): AirlineInfo | null {
  const lower = name.toLowerCase()
  for (const [key, info] of AIRLINE_ENTRIES) {
    if (lower.includes(key)) return info
  }
  return null
}
