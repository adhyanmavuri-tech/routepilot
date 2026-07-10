import { FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Aircraft, NewScheduledFlight, ScheduledFlight } from '../../../shared/types'
import AircraftPicker from '../components/AircraftPicker'

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toDatetimeLocal(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function sameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString()
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addMonths(d: Date, delta: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + delta, 1)
}

function buildCalendarGrid(monthStart: Date): Date[] {
  const gridStart = new Date(monthStart)
  gridStart.setDate(monthStart.getDate() - monthStart.getDay())
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart)
    d.setDate(gridStart.getDate() + i)
    return d
  })
}

function formatDayHeader(d: Date): string {
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(today.getDate() + 1)
  const monthDay = d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
  if (sameDay(d, today)) return `Today · ${monthDay}`
  if (sameDay(d, tomorrow)) return `Tomorrow · ${monthDay}`
  return `${d.toLocaleDateString(undefined, { weekday: 'long' })} · ${monthDay}`
}

function AgendaRow({
  entry,
  ownedAircraft,
  onChanged
}: {
  entry: ScheduledFlight
  ownedAircraft: Aircraft[]
  onChanged: () => void
}): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [sourceIcao, setSourceIcao] = useState(entry.sourceIcao)
  const [destIcao, setDestIcao] = useState(entry.destIcao)
  const [aircraftTitle, setAircraftTitle] = useState(entry.aircraftTitle)
  const [scheduledDateUtc, setScheduledDateUtc] = useState(toDatetimeLocal(entry.scheduledDateUtc))
  const [notes, setNotes] = useState(entry.notes ?? '')

  const handleDelete = async (): Promise<void> => {
    await window.api.schedule.delete(entry.id)
    onChanged()
  }

  const handleToggleCompleted = async (): Promise<void> => {
    await window.api.schedule.update(entry.id, { completed: !entry.completed })
    onChanged()
  }

  const handleSave = async (): Promise<void> => {
    if (!sourceIcao.trim() || !destIcao.trim() || !aircraftTitle.trim() || !scheduledDateUtc) return
    await window.api.schedule.update(entry.id, {
      sourceIcao: sourceIcao.toUpperCase(),
      destIcao: destIcao.toUpperCase(),
      aircraftTitle,
      scheduledDateUtc: new Date(scheduledDateUtc).toISOString(),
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
          <AircraftPicker
            ownedAircraft={ownedAircraft}
            value={aircraftTitle}
            onChange={setAircraftTitle}
            className="flex-1 bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
          />
        </div>
        <input
          type="datetime-local"
          className="bg-slate-900 border border-slate-700 rounded-md px-2 py-1 text-sm"
          value={scheduledDateUtc}
          onChange={(e) => setScheduledDateUtc(e.target.value)}
        />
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
    <li className="flex gap-4">
      <div className="w-16 shrink-0 text-right text-xs text-slate-500 pt-1">{formatTime(entry.scheduledDateUtc)}</div>
      <div
        className={`flex-1 border-l-2 ${entry.completed ? 'border-slate-700' : 'border-sky-500'} pl-3 py-1 flex items-center justify-between gap-2`}
      >
        <div>
          <p className={`text-sm font-medium ${entry.completed ? 'line-through text-slate-500' : ''}`}>
            {entry.sourceIcao} → {entry.destIcao}
            {entry.routeId != null && (
              <Link
                to={`/routes/${entry.routeId}`}
                className="ml-2 text-sky-400 hover:text-sky-300 text-xs no-underline"
              >
                (view route)
              </Link>
            )}
          </p>
          <p className="text-slate-500 text-xs">{entry.aircraftTitle}</p>
          {entry.notes && <p className="text-slate-600 text-xs mt-0.5">{entry.notes}</p>}
        </div>
        <div className="flex gap-3 shrink-0">
          <button onClick={handleToggleCompleted} className="text-emerald-400 hover:text-emerald-300 text-xs">
            {entry.completed ? 'Mark upcoming' : 'Mark flown'}
          </button>
          <button onClick={() => setEditing(true)} className="text-sky-400 hover:text-sky-300 text-xs">
            Edit
          </button>
          <button onClick={handleDelete} className="text-red-400 hover:text-red-300 text-xs">
            Delete
          </button>
        </div>
      </div>
    </li>
  )
}

function Schedule(): JSX.Element {
  const [entries, setEntries] = useState<ScheduledFlight[]>([])
  const [ownedAircraft, setOwnedAircraft] = useState<Aircraft[]>([])
  const [viewMonth, setViewMonth] = useState(() => startOfMonth(new Date()))
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [showAddForm, setShowAddForm] = useState(false)
  const [sourceIcao, setSourceIcao] = useState('')
  const [destIcao, setDestIcao] = useState('')
  const [aircraftTitle, setAircraftTitle] = useState('')
  const [scheduledDateUtc, setScheduledDateUtc] = useState('')

  const refresh = (): void => {
    window.api.schedule.list().then(setEntries)
  }

  useEffect(() => {
    refresh()
    window.api.aircraft.list().then(setOwnedAircraft)
  }, [])

  const entriesOn = (day: Date): ScheduledFlight[] =>
    entries
      .filter((e) => sameDay(new Date(e.scheduledDateUtc), day))
      .sort((a, b) => a.scheduledDateUtc.localeCompare(b.scheduledDateUtc))

  const handleAdd = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    if (!sourceIcao.trim() || !destIcao.trim() || !aircraftTitle.trim() || !scheduledDateUtc) return

    const input: NewScheduledFlight = {
      sourceIcao: sourceIcao.trim().toUpperCase(),
      destIcao: destIcao.trim().toUpperCase(),
      aircraftTitle: aircraftTitle.trim(),
      scheduledDateUtc: new Date(scheduledDateUtc).toISOString(),
      notes: null,
      completed: false,
      routeId: null
    }
    await window.api.schedule.add(input)
    const addedDate = new Date(scheduledDateUtc)
    setViewMonth(startOfMonth(addedDate))
    setSelectedDate(addedDate)
    setSourceIcao('')
    setDestIcao('')
    setAircraftTitle('')
    setScheduledDateUtc('')
    setShowAddForm(false)
    refresh()
  }

  const gridDays = buildCalendarGrid(viewMonth)
  const selectedEntries = entriesOn(selectedDate)
  const today = new Date()

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-xl font-semibold">Schedule</h2>
        <button
          onClick={() => setShowAddForm((v) => !v)}
          className="bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-3 py-1.5 text-sm font-medium"
        >
          {showAddForm ? 'Cancel' : '+ Add flight'}
        </button>
      </div>
      <p className="text-slate-400 text-sm mb-4">
        Plan flights you want to fly. Schedule a route (or a specific live flight) directly from its
        route detail page, or add one manually here.
      </p>

      {showAddForm && (
        <form onSubmit={handleAdd} className="border border-slate-800 rounded-md p-4 mb-6">
          <div className="grid grid-cols-2 gap-2 mb-2">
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
            <AircraftPicker ownedAircraft={ownedAircraft} value={aircraftTitle} onChange={setAircraftTitle} />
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

      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setViewMonth((m) => addMonths(m, -1))} className="text-slate-400 hover:text-white px-2">
          ‹
        </button>
        <p className="font-medium">{viewMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
        <button onClick={() => setViewMonth((m) => addMonths(m, 1))} className="text-slate-400 hover:text-white px-2">
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-6">
        {WEEKDAY_LABELS.map((label) => (
          <div key={label} className="text-center text-slate-500 text-xs font-medium pb-1">
            {label}
          </div>
        ))}
        {gridDays.map((day) => {
          const dayEntries = entriesOn(day)
          const inMonth = day.getMonth() === viewMonth.getMonth()
          const isToday = sameDay(day, today)
          const isSelected = sameDay(day, selectedDate)
          const visible = dayEntries.slice(0, 2)

          return (
            <button
              key={day.toISOString()}
              onClick={() => setSelectedDate(day)}
              className={`text-left border rounded-md p-1 h-20 overflow-hidden transition-colors ${
                isSelected ? 'border-sky-500' : 'border-slate-800 hover:border-slate-700'
              } ${inMonth ? 'bg-slate-900/40' : 'bg-transparent opacity-40'}`}
            >
              <p className={`text-xs ${isToday ? 'text-sky-400 font-semibold' : 'text-slate-400'}`}>{day.getDate()}</p>
              {visible.map((entry) => (
                <p
                  key={entry.id}
                  className={`text-[10px] leading-tight truncate rounded px-1 mt-0.5 ${
                    entry.completed ? 'bg-slate-800 text-slate-500 line-through' : 'bg-sky-900/60 text-sky-300'
                  }`}
                >
                  {entry.sourceIcao}→{entry.destIcao}
                </p>
              ))}
              {dayEntries.length > visible.length && (
                <p className="text-[10px] text-slate-500 mt-0.5">+{dayEntries.length - visible.length} more</p>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between mb-3">
        <p className="text-sm font-semibold text-sky-400">{formatDayHeader(selectedDate)}</p>
        {!sameDay(selectedDate, today) && (
          <button
            onClick={() => {
              setSelectedDate(today)
              setViewMonth(startOfMonth(today))
            }}
            className="text-xs text-slate-500 hover:text-slate-400"
          >
            Jump to today
          </button>
        )}
      </div>

      {selectedEntries.length === 0 ? (
        <p className="text-slate-500 text-sm">No flights scheduled this day.</p>
      ) : (
        <ul className="space-y-3">
          {selectedEntries.map((entry) => (
            <AgendaRow key={entry.id} entry={entry} ownedAircraft={ownedAircraft} onChanged={refresh} />
          ))}
        </ul>
      )}
    </div>
  )
}

export default Schedule
