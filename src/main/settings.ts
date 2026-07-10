import type { AppSettings } from '../shared/types'
import { createJsonStore } from './json-store'

const DEFAULT_SETTINGS: AppSettings = {
  liveProvider: 'none',
  apiKey: '',
  communityFolderPath: '',
  addonLinkerAircraftFolderPath: '',
  addonLinkerSceneryFolderPath: '',
  orbxLibraryFolderPath: '',
  onboardingComplete: false
}

// Stored as a Partial so an older settings.json missing a newer field (e.g. a field added after that
// user's install) merges over DEFAULT_SETTINGS below rather than leaving it undefined at runtime.
const store = createJsonStore<Partial<AppSettings>>('settings.json', {})
export const SETTINGS_STORE_PATH = store.filePath

let settings: AppSettings | null = null

export function getSettings(): AppSettings {
  if (!settings) {
    settings = { ...DEFAULT_SETTINGS, ...store.load() }
  }
  return settings
}

export function updateSettings(input: Partial<AppSettings>): AppSettings {
  settings = { ...getSettings(), ...input }
  store.save(settings)
  return settings
}
