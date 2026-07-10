// Users often think of aircraft in IATA shorthand (e.g. "738") while the bundled route dataset
// (see scripts/iata-icao-aircraft.mjs) stores ICAO type designators (e.g. "B738"). Normalizing
// user input through the same mapping keeps route matching working regardless of which style
// someone types in the aircraft settings page.
const IATA_TO_ICAO: Record<string, string> = {
  '731': 'B731', '732': 'B732', '733': 'B733', '734': 'B734', '735': 'B735',
  '736': 'B736', '737': 'B737', '738': 'B738', '739': 'B739',
  '73G': 'B737', '73H': 'B738', '73W': 'B738', '73J': 'B733', '73C': 'B733',
  '741': 'B741', '742': 'B742', '743': 'B743', '744': 'B744', '748': 'B748',
  '752': 'B752', '753': 'B753', '75W': 'B752',
  '762': 'B762', '763': 'B763', '764': 'B764',
  '772': 'B772', '773': 'B773', '77L': 'B77L', '77W': 'B77W',
  '780': 'B788', '787': 'B788', '788': 'B788', '789': 'B789', '78J': 'B789', '78X': 'B78X',
  '318': 'A318', '319': 'A319', '320': 'A320', '321': 'A321',
  '31N': 'A319', '32A': 'A320', '32N': 'A20N', '32Q': 'A21N', '32S': 'A320',
  '330': 'A330', '332': 'A332', '333': 'A333', '338': 'A338', '339': 'A339',
  '340': 'A340', '342': 'A342', '343': 'A343', '345': 'A345', '346': 'A346',
  '350': 'A350', '359': 'A359', '35K': 'A35K',
  '380': 'A388', '388': 'A388',
  CR2: 'CRJ2', CR7: 'CRJ7', CR9: 'CRJ9', CRJ: 'CRJ2', CRK: 'CRJ9',
  E70: 'E170', E75: 'E175', E90: 'E190', E95: 'E195',
  ER3: 'E135', ER4: 'E145', ERD: 'E135', ERJ: 'E145',
  AT7: 'AT76', AT4: 'AT45', AT5: 'AT45', ATR: 'AT76',
  DH8: 'DH8D', DH4: 'DH8D', DH3: 'DH8C', DH2: 'DH8B', DH1: 'DH8A',
  M80: 'MD82', M81: 'MD82', M82: 'MD82', M83: 'MD83', M87: 'MD87', M88: 'MD88', M90: 'MD90',
  '146': 'BA46', '141': 'BA46', '142': 'BA46', '143': 'BA46',
  D9S: 'DC93', '717': 'B712', SU9: 'SU95', SUJ: 'SU95',
  '100': 'F100', F70: 'F70'
}

export function normalizeIcaoType(input: string): string {
  const upper = input.trim().toUpperCase()
  return IATA_TO_ICAO[upper] ?? upper
}
