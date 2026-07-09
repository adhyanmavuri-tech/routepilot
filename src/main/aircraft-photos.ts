import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import type { AircraftPhoto } from '../shared/types'

// Planespotters.net's public photo API, looked up by tail number (registration) — returns a real
// photo of the exact airframe, so the livery always matches the actual flight rather than a generic
// stock photo of the aircraft type. Free, no key, but requires a descriptive User-Agent identifying
// the app (a generic one gets rejected). See https://www.planespotters.net/photo/api
const USER_AGENT = 'msfs-route-finder/0.1 (personal desktop app, no public contact URL yet)'

interface PhotoCache {
  [registration: string]: AircraftPhoto | null
}

let cache: PhotoCache | null = null

function cachePath(): string {
  return path.join(app.getPath('userData'), 'registration-photos.json')
}

function loadCache(): PhotoCache {
  if (!cache) {
    const p = cachePath()
    cache = fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, 'utf-8')) as PhotoCache) : {}
  }
  return cache
}

function saveCache(): void {
  const p = cachePath()
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, JSON.stringify(cache, null, 2))
}

export async function getPhotoByRegistration(registration: string): Promise<AircraftPhoto | null> {
  const reg = registration.toUpperCase()
  const store = loadCache()

  if (reg in store) return store[reg]

  try {
    const res = await fetch(`https://api.planespotters.net/pub/photos/reg/${encodeURIComponent(reg)}`, {
      headers: { 'User-Agent': USER_AGENT }
    })
    if (!res.ok) {
      store[reg] = null
      saveCache()
      return null
    }
    const data = (await res.json()) as {
      photos?: { thumbnail_large?: { src?: string }; link?: string; photographer?: string }[]
    }
    const photo = data.photos?.[0]
    if (!photo?.thumbnail_large?.src) {
      store[reg] = null
      saveCache()
      return null
    }
    const result: AircraftPhoto = {
      imageUrl: photo.thumbnail_large.src,
      attributionUrl: photo.link ?? 'https://www.planespotters.net',
      photographer: photo.photographer ?? 'Unknown photographer'
    }
    store[reg] = result
    saveCache()
    return result
  } catch {
    return null
  }
}
