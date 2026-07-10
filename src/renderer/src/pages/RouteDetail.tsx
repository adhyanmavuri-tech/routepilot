import { FormEvent, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import type {
  Aircraft,
  AircraftPhoto,
  ApiQuotaInfo,
  AtisInfo,
  LiveEnrichmentResult,
  LiveFlightInfo,
  LiveProviderId,
  OnTimeStats,
  RouteDetail
} from '../../../shared/types'
import { normalizeIcaoType } from '../../../shared/aircraft-types'
import { modelLabelToIcaoType } from '../../../shared/aircraft-model-lookup'
import { buildSimBriefUrl } from '../../../shared/simbrief-export'
import simbriefLogo from '../assets/simbrief-logo.png'
import QuotaBar from '../components/QuotaBar'
import AircraftPicker from '../components/AircraftPicker'

function resolveFallbackIcaoType(route: RouteDetail, ownedAircraft: Aircraft[]): string | null {
  if (route.matchesOwnedAircraft) {
    const normalizedEquipment = new Set(route.equipment.map(normalizeIcaoType))
    const match = ownedAircraft.find((a) => normalizedEquipment.has(normalizeIcaoType(a.icaoType)))
    if (match) return normalizeIcaoType(match.icaoType)
  }
  return route.equipment[0] ? normalizeIcaoType(route.equipment[0]) : null
}

interface LiveAircraftBadge {
  key: string
  fullLabel: string
  matchesOwned: boolean
}

// Derived from whatever "Check live flights" already fetched — no extra API calls — so it's
// current-day data rather than the bundled dataset's 2014 snapshot. Falls back to the live
// provider's raw model string when it can't be resolved to an ICAO type designator.
function computeLiveAircraftBadges(flights: LiveFlightInfo[], ownedIcaoTypes: Set<string>): LiveAircraftBadge[] {
  const seen = new Map<string, LiveAircraftBadge>()
  for (const flight of flights) {
    const icaoType = modelLabelToIcaoType(flight.aircraftLabel)
    const key = icaoType ?? flight.aircraftLabel
    if (seen.has(key)) continue
    seen.set(key, {
      key,
      fullLabel: flight.aircraftLabel,
      matchesOwned: icaoType ? ownedIcaoTypes.has(icaoType) : false
    })
  }
  return Array.from(seen.values())
}

function SimBriefLink({
  sourceIcao,
  destIcao,
  icaoType,
  airlineName,
  flightNumber
}: {
  sourceIcao: string
  destIcao: string
  icaoType: string | null
  airlineName?: string
  flightNumber?: string
}): JSX.Element {
  const url = buildSimBriefUrl({ origIcao: sourceIcao, destIcao, icaoType, airlineName, flightNumber })
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 border border-slate-700 hover:border-sky-600 bg-slate-900 rounded-md px-3 py-1.5 text-sm text-slate-200 hover:text-white transition-colors"
    >
      <img src={simbriefLogo} alt="" className="w-5 h-5 rounded-sm" />
      Export to SimBrief
    </a>
  )
}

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

function LiveFlightRow({
  flight,
  sourceIcao,
  destIcao,
  routeId,
  ownedAircraft,
  fallbackIcaoType
}: {
  flight: LiveFlightInfo
  sourceIcao: string
  destIcao: string
  routeId: number
  ownedAircraft: Aircraft[]
  fallbackIcaoType: string | null
}): JSX.Element {
  const [photo, setPhoto] = useState<AircraftPhoto | null>(null)

  useEffect(() => {
    let cancelled = false
    setPhoto(null)

    const fallbackToGeneric = (): void => {
      window.api.aircraft.genericPhoto(flight.airlineName, flight.aircraftLabel).then((result) => {
        if (!cancelled) setPhoto(result)
      })
    }

    if (flight.registration) {
      window.api.aircraft.photoByRegistration(flight.registration).then((result) => {
        if (cancelled) return
        if (result) {
          setPhoto(result)
        } else {
          fallbackToGeneric()
        }
      })
    } else {
      fallbackToGeneric()
    }

    return () => {
      cancelled = true
    }
  }, [flight.registration, flight.airlineName, flight.aircraftLabel])

  const icaoType = modelLabelToIcaoType(flight.aircraftLabel) ?? fallbackIcaoType
  const matchingOwnedAircraft = icaoType
    ? ownedAircraft.find((a) => normalizeIcaoType(a.icaoType) === normalizeIcaoType(icaoType))
    : undefined

  return (
    <li className="border-b border-slate-800 last:border-0 pb-3 last:pb-0">
      <div className="flex gap-3">
        {photo && (
          <a href={photo.attributionUrl} target="_blank" rel="noreferrer" className="shrink-0">
            <img
              src={photo.imageUrl}
              alt={flight.registration ? `${flight.registration} livery` : `${flight.airlineName} ${flight.aircraftLabel}`}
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
          {flight.registration ? (
            <p className="text-slate-500 text-xs mt-1">Registration: {flight.registration}</p>
          ) : (
            <p className="text-slate-600 text-xs mt-1">No registration reported yet for this flight.</p>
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
          {photo && (
            <p className="text-slate-600 text-xs mt-1">
              Photo by {photo.photographer} ·{' '}
              {photo.source === 'planespotters' ? 'Planespotters.net' : 'Wikimedia Commons (representative photo, not this exact aircraft)'}
            </p>
          )}
          <div className="mt-1 flex flex-wrap gap-2 items-start">
            <SimBriefLink
              sourceIcao={sourceIcao}
              destIcao={destIcao}
              icaoType={icaoType}
              airlineName={flight.airlineName}
              flightNumber={flight.flightNumber}
            />
            <ScheduleButton
              sourceIcao={sourceIcao}
              destIcao={destIcao}
              routeId={routeId}
              ownedAircraft={ownedAircraft}
              defaultAircraftTitle={matchingOwnedAircraft?.nickname ?? ''}
              notes={`${flight.airlineName}${flight.flightNumber ? ` · ${flight.flightNumber}` : ''}`}
              label="Schedule"
              cardLabel="Schedule this flight"
            />
          </div>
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

function ScheduleButton({
  sourceIcao,
  destIcao,
  routeId,
  ownedAircraft,
  defaultAircraftTitle,
  notes,
  label,
  cardLabel
}: {
  sourceIcao: string
  destIcao: string
  routeId: number
  ownedAircraft: Aircraft[]
  defaultAircraftTitle: string
  notes: string | null
  label: string
  cardLabel: string
}): JSX.Element {
  const [open, setOpen] = useState(false)
  const [aircraftTitle, setAircraftTitle] = useState(defaultAircraftTitle)
  const [scheduledDateUtc, setScheduledDateUtc] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setAircraftTitle((current) => current || defaultAircraftTitle)
  }, [defaultAircraftTitle])

  const handleAdd = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (!aircraftTitle.trim() || !scheduledDateUtc) return
    await window.api.schedule.add({
      sourceIcao,
      destIcao,
      aircraftTitle: aircraftTitle.trim(),
      scheduledDateUtc: new Date(scheduledDateUtc).toISOString(),
      notes,
      completed: false,
      routeId
    })
    setSaved(true)
    setOpen(false)
    setScheduledDateUtc('')
  }

  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 border border-slate-700 hover:border-sky-600 bg-slate-900 rounded-md px-3 py-1.5 text-sm text-slate-200 hover:text-white transition-colors"
      >
        {open ? 'Cancel' : saved ? 'Scheduled — add another' : label}
      </button>
      {open && (
        <form onSubmit={handleAdd} className="border border-slate-800 rounded-md p-4 space-y-2 mt-2">
          <p className="text-xs text-slate-500 uppercase mb-1">{cardLabel}</p>
          <div className="flex gap-2">
            <AircraftPicker
              ownedAircraft={ownedAircraft}
              value={aircraftTitle}
              onChange={setAircraftTitle}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            />
            <input
              type="datetime-local"
              className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
              value={scheduledDateUtc}
              onChange={(e) => setScheduledDateUtc(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-4 py-2 text-sm font-medium"
          >
            Add to schedule
          </button>
        </form>
      )}
    </div>
  )
}

function RouteDetailPage(): JSX.Element {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const filterIcaoType = searchParams.get('aircraftType')
  const [route, setRoute] = useState<RouteDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [liveResult, setLiveResult] = useState<LiveEnrichmentResult | null>(null)
  const [liveLoading, setLiveLoading] = useState(false)
  const [ownedAircraft, setOwnedAircraft] = useState<Aircraft[]>([])
  const [showAllFlights, setShowAllFlights] = useState(false)
  const [quota, setQuota] = useState<ApiQuotaInfo | null>(null)
  const [liveProvider, setLiveProvider] = useState<LiveProviderId>('none')

  useEffect(() => {
    if (!id) return
    setLoading(true)
    setLiveResult(null)
    window.api.routes
      .get(Number(id))
      .then(setRoute)
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    window.api.aircraft.list().then(setOwnedAircraft)
    window.api.routes.liveQuota().then(setQuota)
    window.api.settings.get().then((s) => setLiveProvider(s.liveProvider))
  }, [])

  const checkLiveFlights = async (): Promise<void> => {
    if (!route) return
    setLiveLoading(true)
    try {
      const result = await window.api.routes.liveEnrichment(route.sourceIcao, route.destIcao)
      setLiveResult(result)
      window.api.routes.liveQuota().then(setQuota)
    } finally {
      setLiveLoading(false)
    }
  }

  if (loading) return <p className="text-slate-500 text-sm">Loading route...</p>
  if (!route) return <p className="text-slate-500 text-sm">Route not found.</p>

  const fallbackIcaoType = resolveFallbackIcaoType(route, ownedAircraft)
  const matchingOwnedAircraft = ownedAircraft.find(
    (a) => normalizeIcaoType(a.icaoType) === fallbackIcaoType
  )

  const normalizedFilterType = filterIcaoType ? normalizeIcaoType(filterIcaoType) : null
  const allFlights = liveResult?.flights ?? []
  const filteredFlights = normalizedFilterType
    ? allFlights.filter((f) => modelLabelToIcaoType(f.aircraftLabel) === normalizedFilterType)
    : allFlights
  const displayedFlights = normalizedFilterType && !showAllFlights ? filteredFlights : allFlights

  const ownedIcaoTypes = new Set(ownedAircraft.map((a) => normalizeIcaoType(a.icaoType)))
  const liveAircraftBadges = computeLiveAircraftBadges(allFlights, ownedIcaoTypes)

  return (
    <div className="max-w-2xl">
      <Link to="/" className="text-sky-400 text-sm underline">
        ← Back to route finder
      </Link>

      <h2 className="text-2xl font-semibold mt-4 mb-1">
        {route.sourceIcao} → {route.destIcao}
      </h2>
      <div className="flex items-center justify-between mb-4">
        <p className="text-slate-400">{route.airlineName}</p>
        <div className="flex items-center gap-3">
          <SimBriefLink
            sourceIcao={route.sourceIcao}
            destIcao={route.destIcao}
            icaoType={fallbackIcaoType}
            airlineName={route.airlineName}
          />
        </div>
      </div>

      <div className="mb-6">
        <ScheduleButton
          sourceIcao={route.sourceIcao}
          destIcao={route.destIcao}
          routeId={route.id}
          ownedAircraft={ownedAircraft}
          defaultAircraftTitle={matchingOwnedAircraft?.nickname ?? ''}
          notes={null}
          label="Schedule this route"
          cardLabel="Schedule this route"
        />
      </div>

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
        {liveAircraftBadges.length > 0 && (
          <>
            <p className="text-xs text-slate-500 uppercase mb-2">Flying this route today (live)</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {liveAircraftBadges.map((badge) => (
                <span
                  key={badge.key}
                  title={badge.fullLabel}
                  className={`px-2 py-1 rounded text-xs ${
                    badge.matchesOwned ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {badge.key}
                </span>
              ))}
            </div>
            {liveAircraftBadges.some((b) => b.matchesOwned) && (
              <p className="text-emerald-400 text-sm mb-4">You own an aircraft flying this route today.</p>
            )}
          </>
        )}

        {allFlights.length === 0 && (
          <>
            <p className="text-xs text-slate-500 uppercase mb-2">Aircraft on this route (static 2014 dataset)</p>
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
          </>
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

        {quota && quota.provider === liveProvider && (
          <div className="mb-3">
            <p className="text-slate-600 text-xs mb-1">
              {quota.remaining} of {quota.limit} API units left this month
            </p>
            <QuotaBar limit={quota.limit} remaining={quota.remaining} />
          </div>
        )}

        {liveResult?.provider === 'flightaware' && (
          <p className="text-amber-400 text-xs mb-3">
            Experimental — FlightAware AeroAPI integration hasn't been verified against a live
            account, so these results may not match its actual response format.
          </p>
        )}

        {!liveResult && !liveLoading && (
          <p className="text-slate-500 text-sm">
            Uses your configured live provider (see{' '}
            <Link to="/live-data" className="text-sky-400 underline">
              Live Data settings
            </Link>
            ) to look up what's actually flying this route today, including the specific aircraft's
            registration and a real photo of that exact airframe's livery.
          </p>
        )}

        {liveResult?.error && (
          <p className="text-red-400 text-sm">Live lookup failed: {liveResult.error}</p>
        )}

        {liveResult && !liveResult.error && allFlights.length === 0 && (
          <p className="text-slate-500 text-sm">
            No scheduled flights found for today, or no live provider is configured.
          </p>
        )}

        {liveResult && !liveResult.error && allFlights.length > 0 && normalizedFilterType && (
          <p className="text-slate-500 text-xs mb-3">
            {showAllFlights ? (
              <>
                Showing all {allFlights.length} flight{allFlights.length === 1 ? '' : 's'} on this route.{' '}
                <button onClick={() => setShowAllFlights(false)} className="text-sky-400 hover:text-sky-300 underline">
                  Only show {normalizedFilterType}
                </button>
              </>
            ) : (
              <>
                Filtered to {normalizedFilterType} ({filteredFlights.length} of {allFlights.length} flights)
                {filteredFlights.length === 0 &&
                  ' — none matched; the live provider may describe this aircraft type differently.'}{' '}
                <button onClick={() => setShowAllFlights(true)} className="text-sky-400 hover:text-sky-300 underline">
                  Show all flights
                </button>
              </>
            )}
          </p>
        )}

        {liveResult && !liveResult.error && allFlights.length > 0 && displayedFlights.length === 0 && (
          <p className="text-slate-500 text-sm">No flights match the current filter.</p>
        )}

        {liveResult && !liveResult.error && displayedFlights.length > 0 && (
          <ul className="space-y-3">
            {displayedFlights.map((flight, index) => (
              <LiveFlightRow
                key={index}
                flight={flight}
                sourceIcao={route.sourceIcao}
                destIcao={route.destIcao}
                routeId={route.id}
                ownedAircraft={ownedAircraft}
                fallbackIcaoType={fallbackIcaoType}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default RouteDetailPage
