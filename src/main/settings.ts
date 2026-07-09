import fs from 'node:fs'
import path from 'node:path'
import { app } from 'electron'
import type { AppSettings } from '../shared/types'

const DEFAULT_SETTINGS: AppSettings = {
  liveProvider: 'none',
  apiKey: '',
  communityFolderPath: '',
  addonLinkerFolderPath: '',
  onboardingComplete: false
}

let settings: AppSettings | null = null

function settingsPath(): string {
  return path.join(app.getPath('userData'), 'settings.json')
}

export function getSettings(): AppSettings {
  if (!settings) {
    const p = settingsPath()
    settings = fs.existsSync(p)
      ? { ...DEFAULT_SETTINGS, ...(JSON.parse(fs.readFileSync(p, 'utf-8')) as Partial<AppSettings>) }
      : { ...DEFAULT_SETTINGS }
  }
  return settings
}

export function updateSettings(input: Partial<AppSettings>): AppSettings {
  const current = getSettings()
  settings = { ...current, ...input }
  const p = settingsPath()
  fs.mkdirSync(path.dirname(p), { recursive: true })
  fs.writeFileSync(p, JSON.stringify(settings, null, 2))
  return settings
}
