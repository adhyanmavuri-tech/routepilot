import type { NewScheduledFlight, ScheduledFlight } from '../shared/types'
import { createJsonStore } from './json-store'

interface StoreShape {
  nextId: number
  entries: ScheduledFlight[]
}

const store = createJsonStore<StoreShape>('schedule.json', { nextId: 1, entries: [] })
export const SCHEDULE_STORE_PATH = store.filePath

export function listSchedule(): ScheduledFlight[] {
  return store
    .load()
    .entries.slice()
    .sort((a, b) => a.scheduledDateUtc.localeCompare(b.scheduledDateUtc))
}

export function addScheduledFlight(input: NewScheduledFlight): ScheduledFlight {
  const s = store.load()
  const entry: ScheduledFlight = { id: s.nextId++, ...input }
  s.entries.push(entry)
  store.save(s)
  return entry
}

export function updateScheduledFlight(
  id: number,
  patch: Partial<NewScheduledFlight>
): ScheduledFlight | null {
  const s = store.load()
  const entry = s.entries.find((e) => e.id === id)
  if (!entry) return null
  Object.assign(entry, patch)
  store.save(s)
  return entry
}

export function deleteScheduledFlight(id: number): void {
  const s = store.load()
  s.entries = s.entries.filter((e) => e.id !== id)
  store.save(s)
}
