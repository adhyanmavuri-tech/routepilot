import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import type { LogbookEntry, NewLogbookEntry } from '../shared/types'

interface StoreShape {
  nextId: number
  entries: LogbookEntry[]
}

let store: StoreShape | null = null

function storePath(): string {
  return path.join(app.getPath('userData'), 'logbook.json')
}

function loadStore(): StoreShape {
  if (!store) {
    const p = storePath()
    store = fs.existsSync(p)
      ? (JSON.parse(fs.readFileSync(p, 'utf-8')) as StoreShape)
      : { nextId: 1, entries: [] }
  }
  return store
}

function saveStore(): void {
  const p = storePath()
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, JSON.stringify(store, null, 2))
}

export function listLogbook(): LogbookEntry[] {
  return loadStore()
    .entries.slice()
    .sort((a, b) => b.departureTimeUtc.localeCompare(a.departureTimeUtc))
}

export function addLogbookEntry(input: NewLogbookEntry): LogbookEntry {
  const s = loadStore()
  const entry: LogbookEntry = { id: s.nextId++, ...input }
  s.entries.push(entry)
  saveStore()
  return entry
}

export function updateLogbookEntry(id: number, patch: Partial<NewLogbookEntry>): LogbookEntry | null {
  const s = loadStore()
  const entry = s.entries.find((e) => e.id === id)
  if (!entry) return null
  Object.assign(entry, patch)
  saveStore()
  return entry
}

export function deleteLogbookEntry(id: number): void {
  const s = loadStore()
  s.entries = s.entries.filter((e) => e.id !== id)
  saveStore()
}
