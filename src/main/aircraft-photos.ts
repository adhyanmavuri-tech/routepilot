import type { AircraftPhoto } from '../shared/types'
import { createJsonStore } from './json-store'

// Planespotters.net's public photo API, looked up by tail number (registration) — returns a real
// photo of the exact airframe, so the livery always matches the actual flight rather than a generic
// stock photo of the aircraft type. Free, no key, but strictly requires a User-Agent with a real
// contact URL or email — verified live that omitting one (even a descriptive-but-contactless string)
// gets a hard 403 with an explicit error message demanding one, not a soft warning.
const USER_AGENT = 'routepilot/1.0 (+mailto:adhyan.mavuri@gmail.com)'

interface PhotoCache {
  [registration: string]: AircraftPhoto | null
}

const cacheStore = createJsonStore<PhotoCache>('registration-photos.json', {})
export const REGISTRATION_PHOTOS_STORE_PATH = cacheStore.filePath

export async function getPhotoByRegistration(registration: string): Promise<AircraftPhoto | null> {
  const reg = registration.toUpperCase()
  const store = cacheStore.load()

  if (reg in store) return store[reg]

  try {
    const res = await fetch(`https://api.planespotters.net/pub/photos/reg/${encodeURIComponent(reg)}`, {
      headers: { 'User-Agent': USER_AGENT }
    })
    if (!res.ok) {
      // Don't cache a request failure (rate limit, auth/UA rejection, server error) as a permanent
      // "no photo" — only a successful response that genuinely has none should be remembered, or a
      // transient problem (like the UA-rejection bug this exact code hit once) gets baked in forever.
      return null
    }
    const data = (await res.json()) as {
      photos?: { thumbnail_large?: { src?: string }; link?: string; photographer?: string }[]
    }
    const photo = data.photos?.[0]
    if (!photo?.thumbnail_large?.src) {
      store[reg] = null
      cacheStore.save(store)
      return null
    }
    const result: AircraftPhoto = {
      imageUrl: photo.thumbnail_large.src,
      attributionUrl: photo.link ?? 'https://www.planespotters.net',
      photographer: photo.photographer ?? 'Unknown photographer',
      source: 'planespotters'
    }
    store[reg] = result
    cacheStore.save(store)
    return result
  } catch {
    return null
  }
}
