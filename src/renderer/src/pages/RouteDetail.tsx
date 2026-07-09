import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type {
  AircraftPhoto,
  AtisInfo,
  LiveEnrichmentResult,
  LiveFlightInfo,
  OnTimeStats,
  RouteDetail
} from '../../../shared/types'

function OnTimeStatsCard({ sourceIcao, destIcao }: { sourceIcao: string; destIcao: string }): JSX.Element | null {
  const [stats, setStats] = useState<OnTimeStats | null>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    setChecked(false)
    setStats(null)
    window.api.routes.onTimeStats(sourceIcao, destIcao).then((result) => {
      setStats(result)
      setChecked(true)
    })
  }, [sourceIcao, destIcao])

  if (!checked || !stats) return null

  return (
    <div className="border border-slate-800 rounded-md p-4 mb-6">
      <p className="text-xs text-slate-500 uppercase mb-2">Historical on-time performance (UK CAA, 2025)</p>
      <div className="flex gap-6 text-sm">
        <span>
          <span className="text-emerald-400 font-medium">{stats.onTimePercent}%</span>{' '}
          <span className="text-slate-500">on time</span>
        </span>
        <span>
          <span className="font-medium">{stats.averageDelayMins} min</span>{' '}
          <span className="text-slate-500">avg delay</span>
        </span>
        <span>
          <span className="font-medium">{stats.cancelledPercent}%</span>{' '}
          <span className="text-slate-500">cancelled</span>
        </span>
      </div>
      <p className="text-slate-600 text-xs mt-2">
        Based on {stats.flightsMatched.toLocaleString()} flights in 2025 · UK Civil Aviation Authority
      </p>
    </div>
  )
}

function LiveFlightRow({ flight }: { flight: LiveFlightInfo }): JSX.Element {
  const [photo, setPhoto] = useState<AircraftPhoto | null>(null)

  useEffect(() => {
    setPhoto(null)
    if (!flight.registration) return
    window.api.aircraft.photoByRegistration(flight.registration).then(setPhoto)
  }, [flight.registration])

  return (
    <li className="border-b border-slate-800 last:border-0 pb-3 last:pb-0">
      <div className="flex gap-3">
        {photo && (
          <a href={photo.attributionUrl} target="_blank" rel="noreferrer" className="shrink-0">
            <img
              src={photo.imageUrl}
              alt={`${flight.registration} livery`}
              className="w-32 h-20 object-cover rounded-md border border-slate-800"
            />
          </a>
        )}
        <div className="flex-1 text-sm">
          <div className="flex justify-between">
            <span>
              {flight.airlineName}
              {flight.flightNumber ? ` · ${flight.flightNumber}` : ''}
            </span>
            <span className="text-slate-400">{flight.aircraftLabel}</span>
          </div>
          {flight.registration && (
            <p className="text-slate-500 text-xs mt-1">Registration: {flight.registration}</p>
          )}
          {flight.gate && <p className="text-slate-500 text-xs mt-1">Departure gate: {flight.gate}</p>}
          {flight.position && (
            <p className="text-slate-500 text-xs mt-1">
              In flight: {Math.round(flight.position.altitudeFeet).toLocaleString()} ft,{' '}
              {Math.round(flight.position.groundSpeedKt)} kt,{' '}
              {flight.position.verticalSpeedFpm > 50
                ? 'climbing'
                : flight.position.verticalSpeedFpm < -50
                  ? 'descending'
                  : 'level'}{' '}
              ({flight.position.lat.toFixed(2)}, {flight.position.lon.toFixed(2)}) as of{' '}
              {flight.position.reportedAtUtc} UTC
            </p>
          )}
          {photo && <p className="text-slate-600 text-xs mt-1">Photo by {photo.photographer} · Planespotters.net</p>}
        </div>
      </div>
    </li>
  )
}

function AtisCard({ icao, label }: { icao: string; label: string }): JSX.Element {
  const [atis, setAtis] = useState<AtisInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [checked, setChecked] = useState(false)

  const checkAtis = async (): Promise<void> => {
    setLoading(true)
    try {
      const result = await window.api.airport.atis(icao)
      setAtis(result)
      setChecked(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="border border-slate-800 rounded-md p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-slate-500 uppercase">
          {label} ATIS ({icao})
        </p>
        <button
          onClick={checkAtis}
          disabled={loading}
          className="text-sky-400 hover:text-sky-300 text-xs disabled:text-slate-600"
        >
          {loading ? 'Checking...' : 'Check ATIS'}
        </button>
      </div>

      {!checked && !loading && (
        <p className="text-slate-500 text-sm">Generated live from current METAR, no setup needed.</p>
      )}
      {checked && !atis && (
        <p className="text-slate-500 text-sm">No current weather/runway data available for this airport.</p>
      )}
      {atis && (
        <>
          <p className="text-slate-300 text-sm leading-relaxed">{atis.text}</p>
          <p className="text-slate-600 text-xs mt-2">METAR: {atis.metar}</p>
        </>
      )}
    </div>
  )
}

function RouteDetailPage(): JSX.Element {
  const { id } = useParams<{ id: string }>()
  const [route, setRoute] = useState<RouteDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [liveResult, setLiveResult] = useState<LiveEnrichmentResult | null>(null)
  const [liveLoading, setLiveLoading] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setLiveResult(null)
    window.api.routes
      .get(Number(id))
      .then(setRoute)
      .finally(() => setLoading(false))
  }, [id])

  const checkLiveFlights = async (): Promise<void> => {
    if (!route) return
    setLiveLoading(true)
    try {
      const result = await window.api.routes.liveEnrichment(route.sourceIcao, route.destIcao)
      setLiveResult(result)
    } finally {
      setLiveLoading(false)
    }
  }

  if (loading) return <p className="text-slate-500 text-sm">Loading route...</p>
  if (!route) return <p className="text-slate-500 text-sm">Route not found.</p>

  return (
    <div className="max-w-2xl">
      <Link to="/" className="text-sky-400 text-sm underline">
        ← Back to route finder
      </Link>

      <h2 className="text-2xl font-semibold mt-4 mb-1">
        {route.sourceIcao} → {route.destIcao}
      </h2>
      <p className="text-slate-400 mb-6">{route.airlineName}</p>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border border-slate-800 rounded-md p-4">
          <p className="text-xs text-slate-500 uppercase mb-1">Departure</p>
          <p className="font-medium">{route.sourceAirport.name}</p>
          <p className="text-slate-400 text-sm">
            {route.sourceAirport.city}, {route.sourceAirport.country}
          </p>
          <p className="text-slate-500 text-xs mt-1">
            {route.sourceIcao}
            {route.sourceAirport.iata ? ` / ${route.sourceAirport.iata}` : ''}
          </p>
        </div>
        <div className="border border-slate-800 rounded-md p-4">
          <p className="text-xs text-slate-500 uppercase mb-1">Arrival</p>
          <p className="font-medium">{route.destAirport.name}</p>
          <p className="text-slate-400 text-sm">
            {route.destAirport.city}, {route.destAirport.country}
          </p>
          <p className="text-slate-500 text-xs mt-1">
            {route.destIcao}
            {route.destAirport.iata ? ` / ${route.destAirport.iata}` : ''}
          </p>
        </div>
      </div>

      <div className="border border-slate-800 rounded-md p-4 mb-6">
        <p className="text-xs text-slate-500 uppercase mb-1">Distance</p>
        <p className="font-medium">{Math.round(route.distanceNm)} nm</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <AtisCard icao={route.sourceIcao} label="Departure" />
        <AtisCard icao={route.destIcao} label="Arrival" />
      </div>

      <OnTimeStatsCard sourceIcao={route.sourceIcao} destIcao={route.destIcao} />

      <div className="border border-slate-800 rounded-md p-4 mb-6">
        <p className="text-xs text-slate-500 uppercase mb-2">
          Aircraft on this route (static 2014 dataset)
        </p>
        <div className="flex flex-wrap gap-2">
          {route.equipment.map((type) => (
            <span
              key={type}
              className={`px-2 py-1 rounded text-xs ${
                route.matchesOwnedAircraft ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {type}
            </span>
          ))}
        </div>
        {route.matchesOwnedAircraft && (
          <p className="text-emerald-400 text-sm mt-3">You own an aircraft that matches this route.</p>
        )}
      </div>

      <div className="border border-slate-800 rounded-md p-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-slate-500 uppercase">Live flights (today)</p>
          <button
            onClick={checkLiveFlights}
            disabled={liveLoading}
            className="text-sky-400 hover:text-sky-300 text-sm disabled:text-slate-600"
          >
            {liveLoading ? 'Checking...' : 'Check live flights'}
          </button>
        </div>

        {!liveResult && !liveLoading && (
          <p className="text-slate-500 text-sm">
            Uses your configured live provider (see{' '}
            <Link to="/live-data" className="text-sky-400 underline">
              Live Data settings
            </Link>
            ) to look up what's actually flying this route today, including the specific aircraft's
            registration and real livery photo when available.
          </p>
        )}

        {liveResult?.error && (
          <p className="text-red-400 text-sm">Live lookup failed: {liveResult.error}</p>
        )}

        {liveResult && !liveResult.error && liveResult.flights.length === 0 && (
          <p className="text-slate-500 text-sm">
            No scheduled flights found for today, or no live provider is configured.
          </p>
        )}

        {liveResult && !liveResult.error && liveResult.flights.length > 0 && (
          <ul className="space-y-3">
            {liveResult.flights.map((flight, index) => (
              <LiveFlightRow key={index} flight={flight} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default RouteDetailPage
