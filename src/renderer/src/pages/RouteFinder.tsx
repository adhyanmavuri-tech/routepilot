import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Aircraft, RouteFilters, RouteSummary } from '../../../shared/types'

const DISTANCE_PRESETS: { label: string; min?: number; max?: number }[] = [
  { label: 'Any distance' },
  { label: 'Short-haul (< 500nm)', max: 500 },
  { label: 'Regional (500-1500nm)', min: 500, max: 1500 },
  { label: 'Long-haul (> 1500nm)', min: 1500 }
]

const CONTINENT_NAMES: Record<string, string> = {
  AF: 'Africa',
  AN: 'Antarctica',
  AS: 'Asia',
  EU: 'Europe',
  NA: 'North America',
  OC: 'Oceania',
  SA: 'South America'
}

const ANY = 'any'
const ANY_OWNED = 'any-owned'

function RouteFinder(): JSX.Element {
  const [routes, setRoutes] = useState<RouteSummary[]>([])
  const [continents, setContinents] = useState<string[]>([])
  const [aircraft, setAircraft] = useState<Aircraft[]>([])
  const [presetIndex, setPresetIndex] = useState(0)
  const [continent, setContinent] = useState('')
  const [aircraftFilter, setAircraftFilter] = useState(ANY)
  const [onlyOwnedScenery, setOnlyOwnedScenery] = useState(false)
  const [sourceQuery, setSourceQuery] = useState('')
  const [destQuery, setDestQuery] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    window.api.routes.continents().then(setContinents)
    window.api.aircraft.list().then(setAircraft)
  }, [])

  useEffect(() => {
    const onlyOwnedAircraft = aircraftFilter === ANY_OWNED
    const aircraftIcaoType = aircraftFilter !== ANY && aircraftFilter !== ANY_OWNED ? aircraftFilter : undefined

    const filters: RouteFilters = {
      minDistanceNm: DISTANCE_PRESETS[presetIndex].min,
      maxDistanceNm: DISTANCE_PRESETS[presetIndex].max,
      continent: continent || undefined,
      onlyOwnedAircraft,
      aircraftIcaoType,
      onlyOwnedScenery,
      sourceQuery: sourceQuery || undefined,
      destQuery: destQuery || undefined
    }

    const timeout = setTimeout(() => {
      setLoading(true)
      window.api.routes
        .query(filters)
        .then(setRoutes)
        .finally(() => setLoading(false))
    }, 250)

    return () => clearTimeout(timeout)
  }, [presetIndex, continent, aircraftFilter, onlyOwnedScenery, sourceQuery, destQuery])

  return (
    <div>
      <h2 className="text-xl font-semibold mb-1">Find a Route</h2>
      <p className="text-slate-400 text-sm mb-6">
        Real-world airline routes, filterable by distance, destination region, a specific
        departure/arrival, and the aircraft you own.
      </p>

      <div className="flex flex-wrap gap-3 mb-3">
        <input
          className="flex-1 min-w-[220px] bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          placeholder="From (airport, city, or country)"
          value={sourceQuery}
          onChange={(e) => setSourceQuery(e.target.value)}
        />
        <input
          className="flex-1 min-w-[220px] bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          placeholder="To (airport, city, or country)"
          value={destQuery}
          onChange={(e) => setDestQuery(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <select
          className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          value={presetIndex}
          onChange={(e) => setPresetIndex(Number(e.target.value))}
        >
          {DISTANCE_PRESETS.map((preset, index) => (
            <option key={preset.label} value={index}>
              {preset.label}
            </option>
          ))}
        </select>

        <select
          className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          value={continent}
          onChange={(e) => setContinent(e.target.value)}
        >
          <option value="">Any region</option>
          {continents.map((c) => (
            <option key={c} value={c}>
              {CONTINENT_NAMES[c] ?? c}
            </option>
          ))}
        </select>

        <select
          className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          value={aircraftFilter}
          onChange={(e) => setAircraftFilter(e.target.value)}
        >
          <option value={ANY}>Any aircraft</option>
          <option value={ANY_OWNED}>Any of my aircraft</option>
          {aircraft.map((a) => (
            <option key={a.id} value={a.icaoType}>
              {a.nickname}
            </option>
          ))}
        </select>

        <label
          className="flex items-center gap-2 text-sm bg-slate-900 border border-slate-700 rounded-md px-3 py-2"
          title="Based on scenery detected in your Community folder (see Scenery settings)"
        >
          <input
            type="checkbox"
            checked={onlyOwnedScenery}
            onChange={(e) => setOnlyOwnedScenery(e.target.checked)}
          />
          Only airports I have scenery for
        </label>
      </div>

      {loading && <p className="text-slate-500 text-sm">Loading routes...</p>}

      {!loading && routes.length === 0 && (
        <p className="text-slate-500 text-sm">
          No routes match these filters yet. Try widening the distance range, clearing the From/To
          search, or adding aircraft in{' '}
          <Link to="/aircraft" className="text-sky-400 underline">
            My Aircraft
          </Link>
          .
        </p>
      )}

      <ul className="grid gap-2">
        {routes.map((route) => (
          <li key={route.id}>
            <Link
              to={
                aircraftFilter !== ANY && aircraftFilter !== ANY_OWNED
                  ? `/routes/${route.id}?aircraftType=${encodeURIComponent(aircraftFilter)}`
                  : `/routes/${route.id}`
              }
              className="flex items-center justify-between border border-slate-800 rounded-md px-4 py-3 hover:border-sky-600 transition-colors"
            >
              <div>
                <p className="font-medium">
                  {route.sourceIcao} → {route.destIcao}
                  {route.matchesOwnedAircraft && (
                    <span className="ml-2 text-xs text-emerald-400">matches your fleet</span>
                  )}
                  {(route.hasSourceScenery || route.hasDestScenery) && (
                    <>
                      <span
                        className={`ml-2 text-xs ${
                          route.hasSourceScenery ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        departure: {route.hasSourceScenery ? 'has scenery' : 'no scenery'}
                      </span>
                      <span
                        className={`ml-2 text-xs ${
                          route.hasDestScenery ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        arrival: {route.hasDestScenery ? 'has scenery' : 'no scenery'}
                      </span>
                    </>
                  )}
                </p>
                <p className="text-slate-400 text-xs">
                  {route.sourceCity}, {route.sourceCountry} → {route.destCity}, {route.destCountry} ·{' '}
                  {route.airlineName}
                </p>
              </div>
              <p className="text-slate-300 text-sm">{Math.round(route.distanceNm)} nm</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default RouteFinder
