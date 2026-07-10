import { FormEvent, useEffect, useState } from 'react'
import type { Aircraft, InstalledPackage } from '../../../shared/types'

interface DetectedAircraft {
  icaoType: string
  title: string
  manufacturer: string | null
  enabled: boolean
}

function detectedAircraftFrom(packages: InstalledPackage[]): DetectedAircraft[] {
  const seen = new Set<string>()
  const detected: DetectedAircraft[] = []
  for (const pkg of packages) {
    for (const icaoType of pkg.detectedIcaoTypes) {
      const key = `${icaoType}::${pkg.title}`
      if (seen.has(key)) continue
      seen.add(key)
      detected.push({ icaoType, title: pkg.title, manufacturer: pkg.manufacturer, enabled: pkg.enabled })
    }
  }
  return detected
}

function AircraftSettings(): JSX.Element {
  const [aircraft, setAircraft] = useState<Aircraft[]>([])
  const [nickname, setNickname] = useState('')
  const [product, setProduct] = useState('')
  const [icaoType, setIcaoType] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [detected, setDetected] = useState<DetectedAircraft[] | null>(null)
  const [scanning, setScanning] = useState(false)

  const refresh = (): void => {
    window.api.aircraft.list().then(setAircraft)
  }

  useEffect(() => {
    refresh()
  }, [])

  const handleScan = async (): Promise<void> => {
    setScanning(true)
    try {
      const packages = await window.api.scenery.list()
      setDetected(detectedAircraftFrom(packages))
    } finally {
      setScanning(false)
    }
  }

  const handleAddDetected = async (item: DetectedAircraft): Promise<void> => {
    await window.api.aircraft.add({
      nickname: item.title,
      product: item.manufacturer,
      icaoType: item.icaoType
    })
    refresh()
  }

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    setError(null)
    if (!nickname.trim() || !icaoType.trim()) {
      setError('Nickname and ICAO type are required.')
      return
    }
    await window.api.aircraft.add({
      nickname: nickname.trim(),
      product: product.trim() || null,
      icaoType: icaoType.trim()
    })
    setNickname('')
    setProduct('')
    setIcaoType('')
    refresh()
  }

  const handleDelete = async (id: number): Promise<void> => {
    await window.api.aircraft.delete(id)
    refresh()
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-1">My Aircraft</h2>
      <p className="text-slate-400 text-sm mb-6">
        Add the aircraft you own in MSFS, mapped to their real-world type (e.g. PMDG 737-800 → B738 or
        738 — either the ICAO code or common shorthand works). Route suggestions are filtered against
        this list.
      </p>

      <form onSubmit={handleSubmit} className="grid grid-cols-3 gap-3 mb-8">
        <input
          className="col-span-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          placeholder="Nickname (e.g. PMDG 737-800)"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
        />
        <input
          className="col-span-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          placeholder="Product / developer (optional)"
          value={product}
          onChange={(e) => setProduct(e.target.value)}
        />
        <div className="col-span-1 flex gap-2">
          <input
            className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            placeholder="ICAO type (e.g. B738)"
            value={icaoType}
            onChange={(e) => setIcaoType(e.target.value)}
          />
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-4 py-2 text-sm font-medium"
          >
            Add
          </button>
        </div>
        {error && <p className="col-span-3 text-red-400 text-sm">{error}</p>}
      </form>

      <ul className="divide-y divide-slate-800 border border-slate-800 rounded-md">
        {aircraft.length === 0 && (
          <li className="px-4 py-6 text-slate-500 text-sm text-center">
            No aircraft added yet. Add one above to start getting matched route suggestions.
          </li>
        )}
        {aircraft.map((a) => (
          <li key={a.id} className="px-4 py-3 flex items-center justify-between">
            <div>
              <p className="font-medium">{a.nickname}</p>
              <p className="text-slate-400 text-xs">
                {a.product ? `${a.product} · ` : ''}
                ICAO type: {a.icaoType}
              </p>
            </div>
            <button
              onClick={() => handleDelete(a.id)}
              className="text-red-400 hover:text-red-300 text-sm"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <div className="border border-slate-800 rounded-md p-4 mt-8">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-slate-500 uppercase">Detect from Community folder</p>
          <button
            onClick={handleScan}
            disabled={scanning}
            className="text-sky-400 hover:text-sky-300 text-sm disabled:text-slate-600"
          >
            {scanning ? 'Scanning...' : 'Scan now'}
          </button>
        </div>

        {!detected && !scanning && (
          <p className="text-slate-500 text-sm">
            Scans your Community folder (and any Addons Linker or Orbx Central library folders, if
            configured in Scenery settings) for installed payware/freeware aircraft, reading each
            one's real-world ICAO type straight from its aircraft.cfg.
          </p>
        )}

        {detected && (() => {
          const ownedTypes = new Set(aircraft.map((a) => a.icaoType.toUpperCase()))
          const notOwned = detected.filter((d) => !ownedTypes.has(d.icaoType.toUpperCase()))
          if (notOwned.length === 0) {
            return (
              <p className="text-slate-500 text-sm">
                {detected.length === 0
                  ? 'No aircraft with a recognizable ICAO type were found.'
                  : 'Everything detected is already in your list.'}
              </p>
            )
          }
          return (
            <ul className="space-y-1 max-h-96 overflow-y-auto">
              {notOwned.map((item, index) => (
                <li
                  key={index}
                  className="text-sm flex items-center justify-between border-b border-slate-800 py-1.5"
                >
                  <span>
                    {item.title}
                    {!item.enabled && <span className="ml-2 text-xs text-amber-400">disabled</span>}
                    <span className="text-slate-500 text-xs ml-2">{item.icaoType}</span>
                  </span>
                  <button
                    onClick={() => handleAddDetected(item)}
                    className="text-sky-400 hover:text-sky-300 text-xs"
                  >
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )
        })()}
      </div>
    </div>
  )
}

export default AircraftSettings
