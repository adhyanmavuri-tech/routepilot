import fs from 'node:fs'
import { app, shell } from 'electron'
import { REGISTRATION_PHOTOS_STORE_PATH } from './aircraft-photos'
import { GENERIC_AIRCRAFT_PHOTOS_STORE_PATH } from './aircraft-generic-photos'
import { API_QUOTA_STORE_PATH } from './api-quota'
import { SETTINGS_STORE_PATH } from './settings'
import { AIRCRAFT_STORE_PATH } from './aircraft'
import { LOGBOOK_STORE_PATH } from './logbook'
import { SCHEDULE_STORE_PATH } from './schedule'

// Importing each store's resolved path (rather than re-typing its filename here) means this list
// can't silently drift out of sync with the module that actually owns that file — if a store's
// filename ever changes, this list changes with it instead of quietly clearing/deleting nothing.
const CLEARABLE_CACHE_FILES = [
  REGISTRATION_PHOTOS_STORE_PATH,
  GENERIC_AIRCRAFT_PHOTOS_STORE_PATH,
  API_QUOTA_STORE_PATH
]
const ALL_DATA_FILES = [
  SETTINGS_STORE_PATH,
  AIRCRAFT_STORE_PATH,
  LOGBOOK_STORE_PATH,
  SCHEDULE_STORE_PATH,
  ...CLEARABLE_CACHE_FILES
]

function removeIfExists(filePath: string): void {
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
}

export function openDataFolder(): void {
  shell.openPath(app.getPath('userData'))
}

export function clearCaches(): void {
  for (const file of CLEARABLE_CACHE_FILES) removeIfExists(file)
}

// Wipes every file this app writes to userData, then relaunches so the running process picks up
// a clean slate immediately (the in-memory settings/aircraft/logbook caches in each module would
// otherwise keep serving the old data until restart anyway).
export function deleteAllDataAndRelaunch(): void {
  for (const file of ALL_DATA_FILES) removeIfExists(file)
  app.relaunch()
  app.exit(0)
}
