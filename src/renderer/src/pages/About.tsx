import { useEffect, useState } from 'react'
import type { LiveProviderId } from '../../../shared/types'

const PROVIDER_LABELS: Record<LiveProviderId, string> = {
  none: 'None',
  aerodatabox: 'AeroDataBox',
  flightaware: 'FlightAware'
}

function About(): JSX.Element {
  const [version, setVersion] = useState('')
  const [cachesCleared, setCachesCleared] = useState(false)
  const [onboardingReset, setOnboardingReset] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const [summary, setSummary] = useState('')
  const [windowsVersion, setWindowsVersion] = useState('')
  const [liveProvider, setLiveProvider] = useState<LiveProviderId>('none')
  const [whatHappened, setWhatHappened] = useState('')
  const [whatExpected, setWhatExpected] = useState('')
  const [steps, setSteps] = useState('')

  useEffect(() => {
    window.api.app.version().then(setVersion)
    window.api.settings.get().then((s) => setLiveProvider(s.liveProvider))
  }, [])

  const handleClearCaches = async (): Promise<void> => {
    await window.api.app.clearCaches()
    setCachesCleared(true)
    setTimeout(() => setCachesCleared(false), 2000)
  }

  const handleResetOnboarding = async (): Promise<void> => {
    await window.api.settings.update({ onboardingComplete: false })
    setOnboardingReset(true)
    setTimeout(() => setOnboardingReset(false), 2000)
  }

  const handleDeleteAllData = (): void => {
    window.api.app.deleteAllData()
  }

  const bugReportMailto = (): string => {
    const subject = `[Bug] ${summary || '<one-line summary>'}`
    const body = `App version:        v${version}
Windows version:    ${windowsVersion || '(not filled in)'}
Live Data provider: ${PROVIDER_LABELS[liveProvider]}

What happened:
${whatHappened || '(not filled in)'}

What you expected instead:
${whatExpected || '(not filled in)'}

Steps to reproduce:
${steps || '(not filled in)'}

Screenshot or error message: (attach separately if you have one)
`
    return `mailto:adhyan.mavuri@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-1">About</h2>
      <p className="text-slate-400 text-sm mb-6">RoutePilot{version ? ` v${version}` : ''}</p>

      <div className="border border-slate-800 rounded-md p-4 mb-6">
        <p className="text-xs text-slate-500 uppercase mb-3">Credits</p>
        <ul className="text-sm text-slate-300 space-y-1.5">
          <li>
            Route/airport data:{' '}
            <a href="https://github.com/jpatokal/openflights" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              OpenFlights
            </a>
            ,{' '}
            <a href="https://ourairports.com/data/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              OurAirports
            </a>
          </li>
          <li>
            Live flight data:{' '}
            <a href="https://aerodatabox.com/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              AeroDataBox
            </a>
            ,{' '}
            <a href="https://www.flightaware.com/aeroapi/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              FlightAware AeroAPI
            </a>{' '}
            <span className="text-amber-400 text-xs">(Experimental)</span>
          </li>
          <li>
            Aircraft photos:{' '}
            <a href="https://www.planespotters.net/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              Planespotters.net
            </a>
            ,{' '}
            <a href="https://commons.wikimedia.org/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              Wikimedia Commons
            </a>
          </li>
          <li>
            ATIS/METAR:{' '}
            <a href="https://atisgenerator.com/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              atisgenerator.com
            </a>{' '}
            (vATC Suite)
          </li>
          <li>
            Flight plan export:{' '}
            <a href="https://www.simbrief.com/" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              SimBrief
            </a>
          </li>
          <li>
            Historical on-time stats: UK Civil Aviation Authority
          </li>
          <li>
            Sim integration:{' '}
            <a href="https://github.com/EvenAR/node-simconnect" target="_blank" rel="noreferrer" className="text-sky-400 underline">
              node-simconnect
            </a>
          </li>
        </ul>
      </div>

      <div className="border border-slate-800 rounded-md p-4 mb-6">
        <p className="text-xs text-slate-500 uppercase mb-3">Data & Housekeeping</p>
        <p className="text-slate-400 text-sm mb-4">
          Your aircraft list, logbook, schedule, and settings live locally at{' '}
          <button
            onClick={() => window.api.app.openDataFolder()}
            className="text-sky-400 hover:text-sky-300 underline"
          >
            %APPDATA%\routepilot
          </button>
          .
        </p>

        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={handleClearCaches}
            className="border border-slate-700 hover:border-sky-600 rounded-md px-3 py-1.5 text-sm"
          >
            Clear cached photos &amp; API quota
          </button>
          {cachesCleared && <span className="text-emerald-400 text-sm">Cleared</span>}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleResetOnboarding}
            className="border border-slate-700 hover:border-sky-600 rounded-md px-3 py-1.5 text-sm"
          >
            Replay first-launch setup
          </button>
          {onboardingReset && <span className="text-emerald-400 text-sm">Done — go to Route Finder</span>}
        </div>
      </div>

      <div className="border border-slate-800 rounded-md mb-6 overflow-hidden">
        <div className="bg-slate-900 border-b border-slate-800 px-4 py-3">
          <p className="text-sm font-medium">Report a bug</p>
          <p className="text-slate-500 text-xs mt-0.5">
            One person&apos;s inbox, not a formal support system — but a filled-in ticket is far more
            likely to get fixed than "it doesn&apos;t work."
          </p>
        </div>

        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-500 uppercase mb-1">App version</label>
              <input
                disabled
                value={version ? `v${version}` : ''}
                className="w-full bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-sm text-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 uppercase mb-1">Windows version</label>
              <input
                placeholder="e.g. Windows 11 23H2"
                value={windowsVersion}
                onChange={(e) => setWindowsVersion(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 uppercase mb-1">Live Data provider</label>
            <select
              value={liveProvider}
              onChange={(e) => setLiveProvider(e.target.value as LiveProviderId)}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            >
              <option value="none">None</option>
              <option value="aerodatabox">AeroDataBox</option>
              <option value="flightaware">FlightAware</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 uppercase mb-1">Summary</label>
            <input
              placeholder="One-line summary of the bug"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 uppercase mb-1">What happened</label>
            <textarea
              rows={3}
              value={whatHappened}
              onChange={(e) => setWhatHappened(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm resize-none"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 uppercase mb-1">What you expected instead</label>
            <textarea
              rows={2}
              value={whatExpected}
              onChange={(e) => setWhatExpected(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm resize-none"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 uppercase mb-1">Steps to reproduce</label>
            <textarea
              rows={3}
              placeholder={'1.\n2.\n3.'}
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm resize-none"
            />
          </div>

          <a
            href={bugReportMailto()}
            className="inline-block bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-4 py-2 text-sm font-medium"
          >
            Send bug report
          </a>
          <p className="text-slate-600 text-xs">
            Opens your email client with this filled in — attach a screenshot there if you have one.
          </p>
        </div>
      </div>

      <div className="border border-red-900 rounded-md p-4">
        <p className="text-xs text-red-400 uppercase mb-3">Danger zone</p>
        {!confirmingDelete ? (
          <button
            onClick={() => setConfirmingDelete(true)}
            className="border border-red-800 text-red-400 hover:bg-red-950 rounded-md px-3 py-1.5 text-sm"
          >
            Delete all app data
          </button>
        ) : (
          <div>
            <p className="text-red-400 text-sm mb-3">
              This permanently deletes your aircraft list, logbook, schedule, settings, and cached
              data, then restarts the app to a fresh first-launch state. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleDeleteAllData}
                className="bg-red-700 hover:bg-red-600 transition-colors rounded-md px-3 py-1.5 text-sm font-medium"
              >
                Yes, delete everything
              </button>
              <button
                onClick={() => setConfirmingDelete(false)}
                className="text-slate-400 hover:text-slate-300 text-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default About
