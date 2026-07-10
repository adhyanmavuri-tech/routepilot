import { normalizeIcaoType } from '../shared/aircraft-types'
import type { Aircraft, NewAircraft } from '../shared/types'
import { createJsonStore } from './json-store'

interface StoreShape {
  nextId: number
  aircraft: Aircraft[]
}

const store = createJsonStore<StoreShape>('aircraft.json', { nextId: 1, aircraft: [] })
export const AIRCRAFT_STORE_PATH = store.filePath

export function listAircraft(): Aircraft[] {
  return store
    .load()
    .aircraft.slice()
    .sort((a, b) => b.id - a.id)
    .map((a) => ({ ...a, icaoType: normalizeIcaoType(a.icaoType) }))
}

export function addAircraft(input: NewAircraft): Aircraft {
  const s = store.load()
  const aircraft: Aircraft = {
    id: s.nextId++,
    nickname: input.nickname,
    product: input.product,
    icaoType: normalizeIcaoType(input.icaoType),
    createdAt: new Date().toISOString()
  }
  s.aircraft.push(aircraft)
  store.save(s)
  return aircraft
}

export function deleteAircraft(id: number): void {
  const s = store.load()
  s.aircraft = s.aircraft.filter((a) => a.id !== id)
  store.save(s)
}

export function listOwnedIcaoTypes(): string[] {
  return Array.from(new Set(store.load().aircraft.map((a) => normalizeIcaoType(a.icaoType))))
}
