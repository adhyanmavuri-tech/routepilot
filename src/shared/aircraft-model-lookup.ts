// Live providers return a human-readable aircraft model string (e.g. "Boeing 777-300ER") rather
// than an ICAO type designator. This is best-effort pattern matching to recover the designator for
// SimBrief export's "type" field — order matters (more specific patterns like "737 MAX 8" must be
// checked before the plainer "737-800" pattern they could otherwise be confused with).
const MODEL_PATTERNS: { pattern: RegExp; icaoType: string }[] = [
  { pattern: /737\s?max\s?7/i, icaoType: 'B37M' },
  { pattern: /737\s?max\s?8/i, icaoType: 'B38M' },
  { pattern: /737\s?max\s?9/i, icaoType: 'B39M' },
  { pattern: /737-?700/i, icaoType: 'B737' },
  { pattern: /737-?800/i, icaoType: 'B738' },
  { pattern: /737-?900/i, icaoType: 'B739' },
  { pattern: /747-?8/i, icaoType: 'B748' },
  { pattern: /747-?400/i, icaoType: 'B744' },
  { pattern: /757-?200/i, icaoType: 'B752' },
  { pattern: /757-?300/i, icaoType: 'B753' },
  { pattern: /767-?300/i, icaoType: 'B763' },
  { pattern: /777-?300er/i, icaoType: 'B77W' },
  { pattern: /777-?200/i, icaoType: 'B772' },
  { pattern: /777-?300/i, icaoType: 'B773' },
  { pattern: /777-?9/i, icaoType: 'B779' },
  { pattern: /787-?8/i, icaoType: 'B788' },
  { pattern: /787-?9/i, icaoType: 'B789' },
  { pattern: /787-?10/i, icaoType: 'B78X' },
  { pattern: /a220-?100/i, icaoType: 'BCS1' },
  { pattern: /a220-?300/i, icaoType: 'BCS3' },
  { pattern: /a318/i, icaoType: 'A318' },
  { pattern: /a319\s?neo/i, icaoType: 'A19N' },
  { pattern: /a319/i, icaoType: 'A319' },
  { pattern: /a320\s?neo/i, icaoType: 'A20N' },
  { pattern: /a320/i, icaoType: 'A320' },
  { pattern: /a321\s?neo/i, icaoType: 'A21N' },
  { pattern: /a321/i, icaoType: 'A321' },
  { pattern: /a330-?200/i, icaoType: 'A332' },
  { pattern: /a330-?300/i, icaoType: 'A333' },
  { pattern: /a330-?900|a330\s?neo/i, icaoType: 'A339' },
  { pattern: /a340/i, icaoType: 'A346' },
  { pattern: /a350-?900/i, icaoType: 'A359' },
  { pattern: /a350-?1000/i, icaoType: 'A35K' },
  { pattern: /a380/i, icaoType: 'A388' },
  { pattern: /e170/i, icaoType: 'E170' },
  { pattern: /e175/i, icaoType: 'E175' },
  { pattern: /e190/i, icaoType: 'E190' },
  { pattern: /e195-?e2/i, icaoType: 'E295' },
  { pattern: /e195/i, icaoType: 'E195' },
  { pattern: /crj-?700/i, icaoType: 'CRJ7' },
  { pattern: /crj-?900/i, icaoType: 'CRJ9' },
  { pattern: /crj-?1000/i, icaoType: 'CRJX' },
  { pattern: /atr\s?72/i, icaoType: 'AT76' },
  { pattern: /dash\s?8|dhc-?8|q400/i, icaoType: 'DH8D' }
]

export function modelLabelToIcaoType(label: string): string | null {
  for (const { pattern, icaoType } of MODEL_PATTERNS) {
    if (pattern.test(label)) return icaoType
  }
  return null
}
