import { FormEvent, useEffect, useState } from 'react'
import type { AppSettings, InstalledPackage } from '../../../shared/types'

function ScenerySettings(): JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [communityFolderPath, setCommunityFolderPath] = useState('')
  const [addonLinkerAircraftFolderPath, setAddonLinkerAircraftFolderPath] = useState('')
  const [addonLinkerSceneryFolderPath, setAddonLinkerSceneryFolderPath] = useState('')
  const [orbxLibraryFolderPath, setOrbxLibraryFolderPath] = useState('')
  const [detectedPath, setDetectedPath] = useState<string | null>(null)
  const [packages, setPackages] = useState<InstalledPackage[] | null>(null)
  const [scanning, setScanning] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    window.api.settings.get().then((s) => {
      setSettings(s)
      setCommunityFolderPath(s.communityFolderPath)
      setAddonLinkerAircraftFolderPath(s.addonLinkerAircraftFolderPath)
      setAddonLinkerSceneryFolderPath(s.addonLinkerSceneryFolderPath)
      setOrbxLibraryFolderPath(s.orbxLibraryFolderPath)
    })
    window.api.scenery.detectCommunityFolder().then(setDetectedPath)
  }, [])

  const handleSave = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    const updated = await window.api.settings.update({
      communityFolderPath,
      addonLinkerAircraftFolderPath,
      addonLinkerSceneryFolderPath,
      orbxLibraryFolderPath
    })
    setSettings(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleScan = async (): Promise<void> => {
    setScanning(true)
    try {
      const result = await window.api.scenery.list()
      setPackages(result)
    } finally {
      setScanning(false)
    }
  }

  if (!settings) return <p className="text-slate-500 text-sm">Loading...</p>

  const sceneryCount = packages?.filter((p) => p.contentType === 'SCENERY').length ?? 0
  const matchedCount = packages?.filter((p) => p.contentType === 'SCENERY' && p.guessedIcao).length ?? 0

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-1">Scenery</h2>
      <p className="text-slate-400 text-sm mb-6">
        Detects installed scenery and aircraft from your Community folder, so Route Finder can
        prioritize airports you already have scenery for. If you use MSFS Addons Linker or Orbx
        Central, add their library folders too, so add-ons you own but currently have disabled
        still count.
      </p>

      <form onSubmit={handleSave} className="space-y-4 mb-8">
        <div>
          <label className="block text-xs text-slate-500 uppercase mb-1">Community folder</label>
          <input
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            placeholder={detectedPath ?? 'Not auto-detected — enter your Community folder path'}
            value={communityFolderPath}
            onChange={(e) => setCommunityFolderPath(e.target.value)}
          />
          {detectedPath && !communityFolderPath && (
            <p className="text-slate-500 text-xs mt-1">Auto-detected: {detectedPath}</p>
          )}
        </div>

        <div>
          <label className="block text-xs text-slate-500 uppercase mb-1">
            Addons Linker — aircraft folder (optional)
          </label>
          <input
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            placeholder="e.g. D:\MSFS Addons\Aircraft"
            value={addonLinkerAircraftFolderPath}
            onChange={(e) => setAddonLinkerAircraftFolderPath(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 uppercase mb-1">
            Addons Linker — scenery folder (optional)
          </label>
          <input
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            placeholder="e.g. D:\MSFS Addons\Scenery"
            value={addonLinkerSceneryFolderPath}
            onChange={(e) => setAddonLinkerSceneryFolderPath(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs text-slate-500 uppercase mb-1">
            Orbx Central library folder (optional)
          </label>
          <input
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            placeholder="e.g. C:\Orbx Central\Library"
            value={orbxLibraryFolderPath}
            onChange={(e) => setOrbxLibraryFolderPath(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-4 py-2 text-sm font-medium"
          >
            Save
          </button>
          {saved && <span className="text-emerald-400 text-sm">Saved</span>}
        </div>
      </form>

      <div className="border border-slate-800 rounded-md p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-slate-500 uppercase">Installed packages</p>
          <button
            onClick={handleScan}
            disabled={scanning}
            className="text-sky-400 hover:text-sky-300 text-sm disabled:text-slate-600"
          >
            {scanning ? 'Scanning...' : 'Scan now'}
          </button>
        </div>

        {!packages && !scanning && (
          <p className="text-slate-500 text-sm">Click "Scan now" to detect installed add-ons.</p>
        )}

        {packages && (
          <>
            <p className="text-slate-400 text-sm mb-3">
              Found {packages.length} package{packages.length === 1 ? '' : 's'} ({sceneryCount} scenery,{' '}
              {matchedCount} matched to an airport).
            </p>
            <ul className="space-y-1 max-h-96 overflow-y-auto">
              {packages.map((pkg, index) => (
                <li key={index} className="text-sm flex justify-between border-b border-slate-800 py-1.5">
                  <span>
                    {pkg.title}
                    {!pkg.enabled && <span className="ml-2 text-xs text-amber-400">disabled</span>}
                  </span>
                  <span className="text-slate-500 text-xs">
                    {pkg.contentType ?? 'UNKNOWN'}
                    {pkg.guessedIcao ? ` · ${pkg.guessedIcao}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

export default ScenerySettings
