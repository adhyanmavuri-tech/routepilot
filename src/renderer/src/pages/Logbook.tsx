import { FormEvent, useEffect, useState } from 'react'
import type { LogbookEntry, NewLogbookEntry } from '../../../shared/types'

function EntryRow({ entry, onChanged }: { entry: LogbookEntry; onChanged: () => void }): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [sourceIcao, setSourceIcao] = useState(entry.sourceIcao)
  const [destIcao, setDestIcao] = useState(entry.destIcao)
  const [aircraftTitle, setAircraftTitle] = useState(entry.aircraftTitle)
  const [notes, setNotes] = useState(entry.notes ?? '')

  const handleDelete = async (): Promise<void> => {
    await window.api.logbook.delete(entry.id)
    onChanged()
  }

  const handleSave = async (): Promise<void> => {
    await window.api.logbook.update(entry.id, {
      sourceIcao: sourceIcao.toUpperCase(),
      destIcao: destIcao.toUpperCase(),
      aircraftTitle,
      notes: notes || null
    })
    setEditing(false)
    onChanged()
  }

  if (editing) {
    return (
      <li className="border border-slate-800 rounded-md p-3 space-y-2">
        <div className="flex gap-2">
          <input
            className="w-20 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
            value={sourceIcao}
            onChange={(e) => setSourceIcao(e.target.value)}
          />
          <span className="text-slate-500 self-center">→</span>
          <input
            className="w-20 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
            value={destIcao}
            onChange={(e) => setDestIcao(e.target.value)}
          />
          <input
            className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
            value={aircraftTitle}
            onChange={(e) => setAircraftTitle(e.target.value)}
          />
        </div>
        <input
          className="w-full bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
          placeholder="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div className="flex gap-3">
          <button onClick={handleSave} className="text-sky-400 hover:text-sky-300 text-sm">
            Save
          </button>
          <button onClick={() => setEditing(false)} className="text-slate-500 hover:text-slate-400 text-sm">
            Cancel
          </button>
        </div>
      </li>
    )
  }

  return (
    <li className="border border-slate-800 rounded-md p-3 flex items-center justify-between">
      <div>
        <p className="font-medium text-sm">
          {entry.sourceIcao} → {entry.destIcao}
          {entry.auto && <span className="ml-2 text-xs text-emerald-400">auto-logged</span>}
        </p>
        <p className="text-slate-400 text-xs">
          {entry.aircraftTitle} · {new Date(entry.departureTimeUtc).toLocaleString()}
        </p>
        {entry.notes && <p className="text-slate-500 text-xs mt-1">{entry.notes}</p>}
      </div>
      <div className="flex gap-3">
        <button onClick={() => setEditing(true)} className="text-sky-400 hover:text-sky-300 text-sm">
          Edit
        </button>
        <button onClick={handleDelete} className="text-red-400 hover:text-red-300 text-sm">
          Delete
        </button>
      </div>
    </li>
  )
}

function Logbook(): JSX.Element {
  const [entries, setEntries] = useState<LogbookEntry[]>([])
  const [sourceIcao, setSourceIcao] = useState('')
  const [destIcao, setDestIcao] = useState('')
  const [aircraftTitle, setAircraftTitle] = useState('')

  const refresh = (): void => {
    window.api.logbook.list().then(setEntries)
  }

  useEffect(() => {
    refresh()
  }, [])

  const handleAdd = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (!sourceIcao.trim() || !destIcao.trim() || !aircraftTitle.trim()) return

    const now = new Date().toISOString()
    const input: NewLogbookEntry = {
      sourceIcao: sourceIcao.trim().toUpperCase(),
      destIcao: destIcao.trim().toUpperCase(),
      aircraftTitle: aircraftTitle.trim(),
      departureTimeUtc: now,
      arrivalTimeUtc: now,
      auto: false,
      notes: null
    }
    await window.api.logbook.add(input)
    setSourceIcao('')
    setDestIcao('')
    setAircraftTitle('')
    refresh()
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-1">Logbook</h2>
      <p className="text-slate-400 text-sm mb-6">
        Flights are auto-logged when MSFS is connected and a takeoff/landing is detected. You can also
        add flights manually below, and edit or delete any entry — auto-logging is a convenience, not
        an immutable record.
      </p>

      <form onSubmit={handleAdd} className="grid grid-cols-4 gap-2 mb-8">
        <input
          className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          placeholder="From (ICAO)"
          value={sourceIcao}
          onChange={(e) => setSourceIcao(e.target.value)}
        />
        <input
          className="bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          placeholder="To (ICAO)"
          value={destIcao}
          onChange={(e) => setDestIcao(e.target.value)}
        />
        <input
          className="col-span-1 bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
          placeholder="Aircraft"
          value={aircraftTitle}
          onChange={(e) => setAircraftTitle(e.target.value)}
        />
        <button
          type="submit"
          className="bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-4 py-2 text-sm font-medium"
        >
          Add
        </button>
      </form>

      {entries.length === 0 && (
        <p className="text-slate-500 text-sm">
          No flights logged yet. Fly a route with MSFS connected, or add one manually above.
        </p>
      )}

      <ul className="space-y-2">
        {entries.map((entry) => (
          <EntryRow key={entry.id} entry={entry} onChanged={refresh} />
        ))}
      </ul>
    </div>
  )
}

export default Logbook
