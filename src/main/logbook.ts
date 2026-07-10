import type { LogbookEntry, NewLogbookEntry } from '../shared/types'
import { createJsonStore } from './json-store'

interface StoreShape {
  nextId: number
  entries: LogbookEntry[]
}

const store = createJsonStore<StoreShape>('logbook.json', { nextId: 1, entries: [] })
export const LOGBOOK_STORE_PATH = store.filePath

export function listLogbook(): LogbookEntry[] {
  return store
    .load()
    .entries.slice()
    .sort((a, b) => b.departureTimeUtc.localeCompare(a.departureTimeUtc))
}

export function addLogbookEntry(input: NewLogbookEntry): LogbookEntry {
  const s = store.load()
  const entry: LogbookEntry = { id: s.nextId++, ...input }
  s.entries.push(entry)
  store.save(s)
  return entry
}

export function updateLogbookEntry(id: number, patch: Partial<NewLogbookEntry>): LogbookEntry | null {
  const s = store.load()
  const entry = s.entries.find((e) => e.id === id)
  if (!entry) return null
  Object.assign(entry, patch)
  store.save(s)
  return entry
}

export function deleteLogbookEntry(id: number): void {
  const s = store.load()
  s.entries = s.entries.filter((e) => e.id !== id)
  store.save(s)
}
