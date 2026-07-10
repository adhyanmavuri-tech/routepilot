import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'

// Every local data/cache file this app writes (aircraft, logbook, schedule, settings, photo caches,
// API quota) follows the same shape: lazy-load a JSON file from userData with a default fallback,
// mutate in memory, write back on save. One shared implementation instead of seven copies keeps that
// behavior (and any future fix to it, e.g. atomic writes) in one place.
export interface JsonStore<T> {
  load(): T
  save(data: T): void
  filePath: string
}

export function createJsonStore<T>(filename: string, defaultValue: T): JsonStore<T> {
  const filePath = path.join(app.getPath('userData'), filename)
  let cache: T | undefined

  function load(): T {
    if (cache === undefined) {
      cache = fs.existsSync(filePath) ? (JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T) : defaultValue
    }
    return cache
  }

  function save(data: T): void {
    cache = data
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2))
  }

  return { load, save, filePath }
}
