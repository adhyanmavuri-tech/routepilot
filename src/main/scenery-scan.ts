import fs from 'node:fs'
import path from 'node:path'
import { getSettings } from './settings'
import type { InstalledPackage } from '../shared/types'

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

export function getInstalledPackages(): InstalledPackage[] {
  const settings = getSettings()
  const communityPath = settings.communityFolderPath || detectCommunityFolder()
  const addonLinkerPath = settings.addonLinkerFolderPath || null

  const communityEntries = communityPath ? scanFolder(communityPath) : []
  const communityRealPaths = new Set(communityEntries.map((e) => e.realPath))

  const packages: InstalledPackage[] = communityEntries.map((e) => ({
    folderName: e.folderName,
    title: e.title,
    contentType: e.contentType,
    manufacturer: e.manufacturer,
    source: 'community',
    enabled: true,
    guessedIcao: guessIcaoFromTitle(e.title)
  }))

  if (addonLinkerPath) {
    const addonLinkerEntries = scanFolder(addonLinkerPath)
    for (const e of addonLinkerEntries) {
      if (communityRealPaths.has(e.realPath)) continue // already counted via the Community scan
      packages.push({
        folderName: e.folderName,
        title: e.title,
        contentType: e.contentType,
        manufacturer: e.manufacturer,
        source: 'addon-linker',
        enabled: false,
        guessedIcao: guessIcaoFromTitle(e.title)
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
