import { open, Protocol, SimConnectDataType, SimConnectPeriod, SimConnectConstants } from 'node-simconnect'
import type { ConnectionHandle } from 'node-simconnect'
import { findNearestAirport } from './dataset'
import { addLogbookEntry } from './logbook'
import type { SimConnectStatus } from '../shared/types'

// Route suggestions never depend on this — SimConnect is used only to auto-log completed flights.
// Takeoff/landing is detected from `Sim On Ground` transitions, debounced over a few consecutive
// 1Hz samples so a bounced landing or a momentary wheel-hop during taxi doesn't create a false entry.
const APP_NAME = 'MSFS Route Finder'
const DEFINITION_ID = 0
const REQUEST_ID = 0
const RECONNECT_INTERVAL_MS = 10_000
const CONFIRM_TICKS = 3

let handle: ConnectionHandle | null = null

function emptyStatus(): SimConnectStatus {
  return {
    connected: false,
    aircraftTitle: null,
    lat: null,
    lon: null,
    onGround: null,
    altitudeFeet: null,
    groundSpeedKt: null,
    nearestIcao: null
  }
}

let status: SimConnectStatus = emptyStatus()
let pendingDeparture: { icao: string; timeUtc: string; aircraftTitle: string } | null = null
let onGroundStreak: { value: boolean; count: number } | null = null
let confirmedOnGround: boolean | null = null

export function getSimConnectStatus(): SimConnectStatus {
  return status
}

function resetState(): void {
  status = emptyStatus()
  pendingDeparture = null
  onGroundStreak = null
  confirmedOnGround = null
}

function handleUpdate(
  title: string,
  onGround: boolean,
  lat: number,
  lon: number,
  groundSpeedKt: number,
  altitudeFeet: number
): void {
  const nearest = findNearestAirport(lat, lon)

  status = {
    connected: true,
    aircraftTitle: title,
    lat,
    lon,
    onGround,
    altitudeFeet,
    groundSpeedKt,
    nearestIcao: nearest?.icao ?? null
  }

  onGroundStreak = onGroundStreak?.value === onGround ? { value: onGround, count: onGroundStreak.count + 1 } : { value: onGround, count: 1 }

  if (onGroundStreak.count >= CONFIRM_TICKS && confirmedOnGround !== onGround) {
    const wasOnGround = confirmedOnGround
    confirmedOnGround = onGround

    if (wasOnGround === true && onGround === false && nearest) {
      pendingDeparture = { icao: nearest.icao, timeUtc: new Date().toISOString(), aircraftTitle: title }
    } else if (wasOnGround === false && onGround === true && pendingDeparture) {
      addLogbookEntry({
        sourceIcao: pendingDeparture.icao,
        destIcao: nearest?.icao ?? 'UNKN',
        aircraftTitle: pendingDeparture.aircraftTitle,
        departureTimeUtc: pendingDeparture.timeUtc,
        arrivalTimeUtc: new Date().toISOString(),
        auto: true,
        notes: null
      })
      pendingDeparture = null
    }
  }
}

function connect(): void {
  if (handle) return

  open(APP_NAME, Protocol.SunRise)
    .then(({ handle: connection }) => {
      handle = connection

      connection.addToDataDefinition(DEFINITION_ID, 'Title', null, SimConnectDataType.STRING256)
      connection.addToDataDefinition(DEFINITION_ID, 'Sim On Ground', 'bool', SimConnectDataType.INT32)
      connection.addToDataDefinition(DEFINITION_ID, 'Plane Latitude', 'degrees', SimConnectDataType.FLOAT64)
      connection.addToDataDefinition(DEFINITION_ID, 'Plane Longitude', 'degrees', SimConnectDataType.FLOAT64)
      connection.addToDataDefinition(DEFINITION_ID, 'Ground Velocity', 'knots', SimConnectDataType.FLOAT64)
      connection.addToDataDefinition(DEFINITION_ID, 'Indicated Altitude', 'feet', SimConnectDataType.FLOAT64)

      connection.requestDataOnSimObject(
        REQUEST_ID,
        DEFINITION_ID,
        SimConnectConstants.OBJECT_ID_USER,
        SimConnectPeriod.SECOND
      )

      connection.on('simObjectData', (recvData) => {
        if (recvData.requestID !== REQUEST_ID) return
        const title = recvData.data.readString256()
        const onGround = recvData.data.readInt32() === 1
        const lat = recvData.data.readFloat64()
        const lon = recvData.data.readFloat64()
        const groundSpeedKt = recvData.data.readFloat64()
        const altitudeFeet = recvData.data.readFloat64()
        handleUpdate(title, onGround, lat, lon, groundSpeedKt, altitudeFeet)
      })

      const onDisconnect = (): void => {
        handle = null
        resetState()
      }
      connection.on('close', onDisconnect)
      connection.on('quit', onDisconnect)
      connection.on('error', onDisconnect)
    })
    .catch(() => {
      // MSFS isn't running (or SimConnect isn't ready) yet — the next retry tick will try again.
      handle = null
    })
}

export function startSimConnectMonitor(): void {
  connect()
  setInterval(connect, RECONNECT_INTERVAL_MS)
}
