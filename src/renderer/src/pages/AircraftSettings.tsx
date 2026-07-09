import { FormEvent, useEffect, useState } from 'react'
import type { Aircraft } from '../../../shared/types'

function AircraftSettings(): JSX.Element {
  const [aircraft, setAircraft] = useState<Aircraft[]>([])
  const [nickname, setNickname] = useState('')
  const [product, setProduct] = useState('')
  const [icaoType, setIcaoType] = useState('')
  const [error, setError] = useState<string | null>(null)

  const refresh = (): void => {
    window.api.aircraft.list().then(setAircraft)
  }

  useEffect(() => {
    refresh()
  }, [])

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
    </div>
  )
}

export default AircraftSettings
