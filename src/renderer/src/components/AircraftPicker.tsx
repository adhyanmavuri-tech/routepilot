import { useState } from 'react'
import type { Aircraft } from '../../../shared/types'

// A plain text input works for any aircraft name, but a dropdown of owned aircraft avoids retyping
// (and typos) for the common case. "Other" drops back to free text for anything not in the owned list.
function AircraftPicker({
  ownedAircraft,
  value,
  onChange,
  className
}: {
  ownedAircraft: Aircraft[]
  value: string
  onChange: (value: string) => void
  className?: string
}): JSX.Element {
  const isCustom = value !== '' && !ownedAircraft.some((a) => a.nickname === value)
  const [useCustom, setUseCustom] = useState(isCustom)

  if (useCustom) {
    return (
      <div className="flex gap-1">
        <input
          className={className ?? 'flex-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm'}
          placeholder="Aircraft name"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {ownedAircraft.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setUseCustom(false)
              onChange('')
            }}
            className="text-xs text-slate-500 hover:text-slate-400 px-1 shrink-0"
          >
            Pick from list
          </button>
        )}
      </div>
    )
  }

  return (
    <select
      className={className ?? 'bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm'}
      value={value}
      onChange={(e) => {
        if (e.target.value === '__other__') {
          setUseCustom(true)
          onChange('')
        } else {
          onChange(e.target.value)
        }
      }}
    >
      <option value="" disabled>
        Select aircraft…
      </option>
      {ownedAircraft.map((a) => (
        <option key={a.id} value={a.nickname}>
          {a.nickname}
        </option>
      ))}
      <option value="__other__">Other (type manually)</option>
    </select>
  )
}

export default AircraftPicker
