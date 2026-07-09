import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import { normalizeIcaoType } from './aircraft-types'
import type { Aircraft, NewAircraft } from '../shared/types'

interface StoreShape {
  nextId: number
  aircraft: Aircraft[]
}

let store: StoreShape | null = null

function storePath(): string {
  return path.join(app.getPath('userData'), 'aircraft.json')
}

function loadStore(): StoreShape {
  if (!store) {
    const p = storePath()
    store = fs.existsSync(p)
      ? (JSON.parse(fs.readFileSync(p, 'utf-8')) as StoreShape)
      : { nextId: 1, aircraft: [] }
  }
  return store
}

function saveStore(): void {
  const p = storePath()
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, JSON.stringify(store, null, 2))
}

export function listAircraft(): Aircraft[] {
  return loadStore()
    .aircraft.slice()
    .sort((a, b) => b.id - a.id)
    .map((a) => ({ ...a, icaoType: normalizeIcaoType(a.icaoType) }))
}

export function addAircraft(input: NewAircraft): Aircraft {
  const s = loadStore()
  const aircraft: Aircraft = {
    id: s.nextId++,
    nickname: input.nickname,
    product: input.product,
    icaoType: normalizeIcaoType(input.icaoType),
    createdAt: new Date().toISOString()
  }
  s.aircraft.push(aircraft)
  saveStore()
  return aircraft
}

export function deleteAircraft(id: number): void {
  const s = loadStore()
  s.aircraft = s.aircraft.filter((a) => a.id !== id)
  saveStore()
}

export function listOwnedIcaoTypes(): string[] {
  return Array.from(new Set(loadStore().aircraft.map((a) => normalizeIcaoType(a.icaoType))))
}
