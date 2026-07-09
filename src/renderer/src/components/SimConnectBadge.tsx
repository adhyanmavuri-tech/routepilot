import { useEffect, useState } from 'react'
import type { SimConnectStatus } from '../../../shared/types'

const POLL_INTERVAL_MS = 3000

function SimConnectBadge(): JSX.Element {
  const [status, setStatus] = useState<SimConnectStatus | null>(null)

  useEffect(() => {
    const poll = (): void => {
      window.api.simconnect.status().then(setStatus)
    }
    poll()
    const interval = setInterval(poll, POLL_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [])

  if (!status) return <span className="text-xs text-slate-600">...</span>

  if (!status.connected) {
    return (
      <span className="text-xs text-slate-500 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-slate-600" />
        MSFS not connected
      </span>
    )
  }

  return (
    <span className="text-xs text-emerald-400 flex items-center gap-1.5" title={status.aircraftTitle ?? undefined}>
      <span className="w-2 h-2 rounded-full bg-emerald-400" />
      {status.aircraftTitle ?? 'Connected'}
      {status.nearestIcao ? ` · near ${status.nearestIcao}` : ''}
      {status.onGround === false ? ' · in flight' : ''}
    </span>
  )
}

export default SimConnectBadge
