import type { AircraftPhoto } from '../shared/types'
import { createJsonStore } from './json-store'

// Fallback for when a live flight has no registration (so Planespotters has nothing to look up):
// a real spotter photo of that specific airline + aircraft type, via Wikimedia Commons' search API.
// This is NOT the same thing that was tried and rejected earlier in this project — that pulled a
// generic stock photo of just the aircraft TYPE (no airline livery matching at all), which is
// presumably why it looked wrong. Searching "{airline} {type}" together and requiring a real match
// gives an actual photo of that airline's livery on that aircraft type, just not that exact airframe.
//
// Verified live: Commons' search API has no reliable quality signal in its ranking (a cropped tail
// close-up or a distant airport-fence shot ranks fine), so results are filtered for resolution and a
// landscape-ish aspect ratio before accepting one, rather than trusting the first hit blindly.
const USER_AGENT = 'routepilot/1.0 (+mailto:adhyan.mavuri@gmail.com)'
const API_BASE = 'https://commons.wikimedia.org/w/api.php'
const MIN_WIDTH = 1000
const MIN_HEIGHT = 500
const MIN_ASPECT = 1.2
const MAX_ASPECT = 3.0

interface PhotoCache {
  [key: string]: AircraftPhoto | null
}

const cacheStore = createJsonStore<PhotoCache>('generic-aircraft-photos.json', {})
export const GENERIC_AIRCRAFT_PHOTOS_STORE_PATH = cacheStore.filePath

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

interface ImageInfo {
  width?: number
  height?: number
  thumburl?: string
  descriptionurl?: string
  extmetadata?: { Artist?: { value?: string } }
}

interface ImageInfoResponse {
  query?: {
    pages?: Record<string, { imageinfo?: ImageInfo[] }>
  }
}

function isGoodCandidate(info: ImageInfo): boolean {
  if (!info.width || !info.height || !info.thumburl) return false
  if (info.width < MIN_WIDTH || info.height < MIN_HEIGHT) return false
  const aspect = info.width / info.height
  return aspect >= MIN_ASPECT && aspect <= MAX_ASPECT
}

export async function getGenericAircraftPhoto(
  airlineName: string,
  aircraftLabel: string
): Promise<AircraftPhoto | null> {
  const key = `${airlineName}__${aircraftLabel}`.toLowerCase()
  const store = cacheStore.load()
  if (key in store) return store[key]

  try {
    const searchQuery = `${airlineName} ${aircraftLabel} filetype:bitmap`
    const searchUrl =
      `${API_BASE}?action=query&format=json&list=search&srnamespace=6&srlimit=10` +
      `&srsearch=${encodeURIComponent(searchQuery)}`
    const searchRes = await fetch(searchUrl, { headers: { 'User-Agent': USER_AGENT } })
    if (!searchRes.ok) return null

    const searchData = (await searchRes.json()) as { query?: { search?: { title: string }[] } }
    const titles = (searchData.query?.search ?? []).map((r) => r.title)
    if (titles.length === 0) {
      store[key] = null
      cacheStore.save(store)
      return null
    }

    const infoUrl =
      `${API_BASE}?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size` +
      `&iiurlwidth=800&titles=${encodeURIComponent(titles.join('|'))}`
    const infoRes = await fetch(infoUrl, { headers: { 'User-Agent': USER_AGENT } })
    if (!infoRes.ok) return null

    const infoData = (await infoRes.json()) as ImageInfoResponse
    const pages = Object.values(infoData.query?.pages ?? {})

    for (const page of pages) {
      const info = page.imageinfo?.[0]
      if (!info || !isGoodCandidate(info)) continue

      const result: AircraftPhoto = {
        imageUrl: info.thumburl!,
        attributionUrl: info.descriptionurl ?? 'https://commons.wikimedia.org',
        photographer: info.extmetadata?.Artist?.value
          ? stripHtml(info.extmetadata.Artist.value)
          : 'Unknown photographer',
        source: 'wikimedia-commons'
      }
      store[key] = result
      cacheStore.save(store)
      return result
    }

    // Search returned hits, but none passed the quality filter — a genuine "nothing good enough"
    // result, safe to cache (unlike a request failure).
    store[key] = null
    cacheStore.save(store)
    return null
  } catch {
    return null
  }
}
