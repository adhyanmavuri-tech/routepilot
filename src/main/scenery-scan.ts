import fs from 'node:fs'
import path from 'node:path'
import { getSettings } from './settings'
import { getAirport, loadDataset } from './dataset'
import { normalizeIcaoType } from '../shared/aircraft-types'
import type { Airport, InstalledPackage } from '../shared/types'

interface PackageManifest {
  title?: string
  content_type?: string
  manufacturer?: string
}

function defaultSteamCommunityPath(): string | null {
  if (!process.env.APPDATA) return null
  const p = path.join(process.env.APPDATA, 'Microsoft Flight Simulator 2024', 'Packages', 'Community')
  return fs.existsSync(p) ? p : null
}

function defaultMsStoreCommunityPath(): string | null {
  if (!process.env.LOCALAPPDATA) return null
  const p = path.join(
    process.env.LOCALAPPDATA,
    'Packages',
    'Microsoft.Limitless_8wekyb3d8bbwe',
    'LocalCache',
    'Packages',
    'Community'
  )
  return fs.existsSync(p) ? p : null
}

export function detectCommunityFolder(): string | null {
  return defaultSteamCommunityPath() ?? defaultMsStoreCommunityPath()
}

// Best-effort: many scenery package titles include the airport's ICAO code as a standalone
// 4-letter all-caps token (e.g. "KJFK - John F Kennedy Intl"), but there's no universal naming
// convention across developers, so this will miss packages that don't follow that pattern.
function guessIcaoFromTitle(title: string): string | null {
  const match = title.match(/\b[A-Z]{4}\b/)
  return match ? match[0] : null
}

const GENERIC_AIRPORT_WORDS = new Set([
  'international',
  'airport',
  'intl',
  'regional',
  'municipal',
  'field',
  'airfield',
  'aerodrome',
  'airpark',
  'air',
  'base',
  'county',
  'national'
])

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

function stripGenericWords(name: string): string {
  return name
    .split(' ')
    .filter((w) => w && !GENERIC_AIRPORT_WORDS.has(w))
    .join(' ')
}

interface NameKeyEntry {
  key: string
  airports: Airport[]
}

let nameKeyIndex: NameKeyEntry[] | null = null

// Falls back to the airport's city/name for packages whose title has no ICAO code at all
// (e.g. "FlyTampa - Vancouver", "iniBuilds - Heathrow"). Keys are sorted longest-first so a more
// specific match (e.g. "london heathrow") wins over a broader one (e.g. "london"), and a key
// shared by more than one distinct airport is skipped rather than guessed — a wrong scenery
// match is worse than no match. Restricted to airports with an IATA code: small/private strips
// without one (heliports, seaplane bases, grass fields) share city names with well-known airports
// far too often — e.g. a UK airfield in the village of "York" would otherwise falsely match a
// title like "FlyTampa - New York".
function buildNameKeyIndex(): NameKeyEntry[] {
  if (nameKeyIndex) return nameKeyIndex

  const { airports } = loadDataset()
  const byKey = new Map<string, Airport[]>()

  const addKey = (rawKey: string, airport: Airport): void => {
    const key = normalizeText(rawKey)
    if (!key || key.length < 4) return // too short to be a reliable match
    const list = byKey.get(key)
    if (list) {
      if (!list.includes(airport)) list.push(airport)
    } else {
      byKey.set(key, [airport])
    }
  }

  for (const airport of airports) {
    if (!airport.iata) continue
    if (airport.city) addKey(airport.city, airport)
    const strippedName = stripGenericWords(normalizeText(airport.name))
    if (strippedName) {
      addKey(strippedName, airport)
      // also index individual distinctive words from the name (e.g. "heathrow" out of "london
      // heathrow"), so a title using just the airport's popular nickname still matches
      for (const word of strippedName.split(' ')) {
        if (word.length >= 5) addKey(word, airport)
      }
    }
  }

  nameKeyIndex = Array.from(byKey.entries())
    .map(([key, list]) => ({ key, airports: list }))
    .sort((a, b) => b.key.length - a.key.length)

  return nameKeyIndex
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Airport name -> ICAO: looks up whichever indexed city/name key appears in the title.
function airportNameToIcao(title: string): string | null {
  const normalizedTitle = normalizeText(title)
  for (const entry of buildNameKeyIndex()) {
    if (!new RegExp(`\\b${escapeRegex(entry.key)}\\b`).test(normalizedTitle)) continue
    const uniqueIcaos = new Set(entry.airports.map((a) => a.icao))
    if (uniqueIcaos.size === 1) return entry.airports[0].icao
    // ambiguous — this key matches more than one distinct airport, try a shorter/different key
  }
  return null
}

function guessIcao(title: string): string | null {
  return guessIcaoFromTitle(title) ?? airportNameToIcao(title)
}

// Last resort for packages whose title gives no usable signal at all (e.g. FlyTampa's Toronto
// package is just titled "Toronto" — ambiguous, since Toronto has two airports with IATA codes,
// CYYZ and CYTZ). Real scenery packages consistently embed the target ICAO throughout their own
// asset filenames (texture names, version files, object names) even when the title doesn't
// mention it — e.g. FlyTampa's Toronto package has "cyyz" in 1010 of its 1180 file paths. Reads
// layout.json (which every MSFS package ships, listing every file) instead of walking the real
// directory tree, since layout.json is one small JSON read vs. potentially thousands of stats.
// Requires the same token to recur across many distinct files before trusting it, and requires it
// to be a real ICAO in our dataset, so a one-off coincidental 4-letter match in some asset name
// doesn't get treated as a discovery.
const MIN_FILE_MATCHES = 5

function guessIcaoFromPackageFiles(packageRealPath: string): string | null {
  const layoutPath = path.join(packageRealPath, 'layout.json')
  if (!fs.existsSync(layoutPath)) return null

  let filePaths: string[]
  try {
    const layout = JSON.parse(fs.readFileSync(layoutPath, 'utf-8')) as { content?: { path?: string }[] }
    filePaths = (layout.content ?? []).map((e) => e.path).filter((p): p is string => !!p)
  } catch {
    return null
  }

  const counts = new Map<string, number>()
  for (const filePath of filePaths) {
    const upper = filePath.toUpperCase()
    const tokensInPath = new Set<string>()
    // Overlapping sliding window, not a regex split — ICAO codes are often embedded with no
    // delimiter (e.g. "FTCYYZ_ALBD.PNG"), so a non-overlapping token scan would misalign and
    // skip right past them (e.g. splitting "FTCYYZ" into "FTCY" + "YZ" and missing "CYYZ").
    for (let i = 0; i <= upper.length - 4; i++) {
      const candidate = upper.slice(i, i + 4)
      if (/^[A-Z]{4}$/.test(candidate)) tokensInPath.add(candidate)
    }
    for (const token of tokensInPath) {
      counts.set(token, (counts.get(token) ?? 0) + 1)
    }
  }

  let bestIcao: string | null = null
  let bestCount = 0
  for (const [token, count] of counts) {
    if (count < MIN_FILE_MATCHES || count <= bestCount) continue
    if (!getAirport(token)) continue
    bestIcao = token
    bestCount = count
  }
  return bestIcao
}

const ICAO_TYPE_DESIGNATOR_RE = /icao_type_designator\s*=\s*"?([A-Za-z0-9]+)"?/i

// Reads each variation's aircraft.cfg under SimObjects/Airplanes rather than trusting the
// manifest's content_type (many third-party packages leave it as MISC), so this works even for
// mislabeled packages. Livery-only packages (no [GENERAL] block, just a base_container reference)
// yield nothing for that variation folder, which is fine — other variations in the same package
// may still resolve, and a pure-livery package correctly detects no aircraft type of its own.
function scanAircraftIcaoTypes(packageRealPath: string): string[] {
  const airplanesDir = path.join(packageRealPath, 'SimObjects', 'Airplanes')
  if (!fs.existsSync(airplanesDir)) return []

  const types = new Set<string>()
  let variationFolders: string[]
  try {
    variationFolders = fs.readdirSync(airplanesDir)
  } catch {
    return []
  }

  for (const folderName of variationFolders) {
    const cfgPath = path.join(airplanesDir, folderName, 'aircraft.cfg')
    if (!fs.existsSync(cfgPath)) continue
    try {
      const contents = fs.readFileSync(cfgPath, 'utf-8')
      const match = contents.match(ICAO_TYPE_DESIGNATOR_RE)
      if (match) types.add(normalizeIcaoType(match[1]))
    } catch {
      continue // unreadable file — skip
    }
  }

  return Array.from(types)
}

function readManifest(packageDir: string): PackageManifest | null {
  const manifestPath = path.join(packageDir, 'manifest.json')
  if (!fs.existsSync(manifestPath)) return null
  try {
    return JSON.parse(fs.readFileSync(manifestPath, 'utf-8')) as PackageManifest
  } catch {
    return null
  }
}

interface ScannedEntry {
  folderName: string
  title: string
  contentType: string | null
  manufacturer: string | null
  realPath: string
}

function scanFolder(rootPath: string): ScannedEntry[] {
  if (!fs.existsSync(rootPath)) return []

  const entries: ScannedEntry[] = []
  for (const folderName of fs.readdirSync(rootPath)) {
    const packageDir = path.join(rootPath, folderName)
    let stat: fs.Stats
    try {
      stat = fs.statSync(packageDir) // follows symlinks, so Addon Linker's linked-in packages resolve fine
    } catch {
      continue // broken symlink (target removed/unavailable) — skip
    }
    if (!stat.isDirectory()) continue

    const manifest = readManifest(packageDir)
    if (!manifest) continue

    entries.push({
      folderName,
      title: manifest.title ?? folderName,
      contentType: manifest.content_type ?? null,
      manufacturer: manifest.manufacturer ?? null,
      realPath: fs.realpathSync(packageDir)
    })
  }
  return entries
}

function resolveIcao(entry: ScannedEntry): string | null {
  const fromTitle = guessIcao(entry.title)
  if (fromTitle) return fromTitle
  // Only worth the file-scan cost for actual scenery packages whose title gave us nothing.
  if (entry.contentType !== 'SCENERY') return null
  return guessIcaoFromPackageFiles(entry.realPath)
}

export function getInstalledPackages(): InstalledPackage[] {
  const settings = getSettings()
  const communityPath = settings.communityFolderPath || detectCommunityFolder()

  const communityEntries = communityPath ? scanFolder(communityPath) : []
  const seenRealPaths = new Set(communityEntries.map((e) => e.realPath))

  const packages: InstalledPackage[] = communityEntries.map((e) => ({
    folderName: e.folderName,
    title: e.title,
    contentType: e.contentType,
    manufacturer: e.manufacturer,
    source: 'community',
    enabled: true,
    guessedIcao: resolveIcao(e),
    detectedIcaoTypes: scanAircraftIcaoTypes(e.realPath)
  }))

  // Addons Linker and Orbx Central both keep their own library outside the Community folder and
  // symlink whichever packages are currently enabled into it — so the Community scan above already
  // catches everything enabled. Scanning these extra roots too surfaces packages the user owns but
  // currently has disabled/unlinked, which Community-folder scanning alone can't see. Kept as three
  // separate settings (rather than one shared path) since users commonly keep aircraft and scenery
  // libraries in different folders, and Orbx Central manages its own library independently of
  // Addons Linker.
  const extraRoots = [
    settings.addonLinkerAircraftFolderPath,
    settings.addonLinkerSceneryFolderPath,
    settings.orbxLibraryFolderPath
  ].filter((p): p is string => !!p)

  for (const rootPath of extraRoots) {
    for (const e of scanFolder(rootPath)) {
      if (seenRealPaths.has(e.realPath)) continue // already counted via Community or another root
      seenRealPaths.add(e.realPath)
      packages.push({
        folderName: e.folderName,
        title: e.title,
        contentType: e.contentType,
        manufacturer: e.manufacturer,
        source: 'addon-linker',
        enabled: false,
        guessedIcao: resolveIcao(e),
        detectedIcaoTypes: scanAircraftIcaoTypes(e.realPath)
      })
    }
  }

  return packages
}

export function getOwnedSceneryIcaos(): Set<string> {
  const packages = getInstalledPackages()
  const icaos = new Set<string>()
  for (const pkg of packages) {
    if (pkg.contentType === 'SCENERY' && pkg.guessedIcao) icaos.add(pkg.guessedIcao)
  }
  return icaos
}
