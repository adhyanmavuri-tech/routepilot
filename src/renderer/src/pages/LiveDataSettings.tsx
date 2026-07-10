import { FormEvent, useEffect, useState } from 'react'
import { LIVE_PROVIDERS } from '../providerInfo'
import QuotaBar from '../components/QuotaBar'
import type { ApiQuotaInfo, AppSettings, LiveProviderId } from '../../../shared/types'

function LiveDataSettings(): JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [provider, setProvider] = useState<LiveProviderId>('none')
  const [saved, setSaved] = useState(false)
  const [quota, setQuota] = useState<ApiQuotaInfo | null>(null)

  useEffect(() => {
    window.api.settings.get().then((s: AppSettings) => {
      setSettings(s)
      setApiKey(s.apiKey)
      setProvider(s.liveProvider)
    })
    window.api.routes.liveQuota().then(setQuota)
  }, [])

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault()
    const updated = await window.api.settings.update({ liveProvider: provider, apiKey })
    setSettings(updated)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (!settings) return <p className="text-slate-500 text-sm">Loading...</p>

  const selectedProvider = LIVE_PROVIDERS.find((p) => p.id === provider)

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-xl font-semibold mb-1">Live Data</h2>
      <p className="text-slate-400 text-sm mb-6">
        The bundled route dataset is a free static snapshot (airline/aircraft data hasn&apos;t been
        updated since 2014). Optionally connect a live flight-data provider with your own API key to
        see current airline/aircraft info on a route&apos;s detail page.
      </p>

      {quota && quota.provider === provider && (
        <div className="mb-6 border border-slate-800 rounded-md px-3 py-2">
          <div className="flex items-center justify-between text-sm text-slate-300 mb-2">
            <span>
              {quota.remaining} of {quota.limit} API units remaining this month
            </span>
            <span className="text-slate-500 text-xs">
              updated {new Date(quota.updatedAt).toLocaleString()}
            </span>
          </div>
          <QuotaBar limit={quota.limit} remaining={quota.remaining} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <label
            className={`flex items-start gap-3 border border-slate-800 rounded-md p-3 cursor-pointer ${
              provider === 'none' ? 'border-sky-600 bg-slate-900' : ''
            }`}
          >
            <input
              type="radio"
              name="provider"
              className="mt-1"
              checked={provider === 'none'}
              onChange={() => setProvider('none')}
            />
            <span>
              <span className="block font-medium">None (static dataset only)</span>
              <span className="block text-slate-400 text-xs">
                Route details show only the bundled 2014 OpenFlights data.
              </span>
            </span>
          </label>

          {LIVE_PROVIDERS.map((p) => (
            <label
              key={p.id}
              className={`flex items-start gap-3 border border-slate-800 rounded-md p-3 cursor-pointer ${
                provider === p.id ? 'border-sky-600 bg-slate-900' : ''
              }`}
            >
              <input
                type="radio"
                name="provider"
                className="mt-1"
                checked={provider === p.id}
                onChange={() => setProvider(p.id)}
              />
              <span>
                <span className="block font-medium">
                  {p.label}
                  {p.recommended && <span className="ml-2 text-xs text-emerald-400">Recommended</span>}
                  {p.experimental && <span className="ml-2 text-xs text-amber-400">Experimental</span>}
                </span>
                <span className="block text-slate-400 text-xs">{p.summary}</span>
              </span>
            </label>
          ))}

          <div className="flex items-start gap-3 border border-slate-800 rounded-md p-3 text-slate-500">
            <input type="radio" disabled className="mt-1" />
            <span>
              <span className="block font-medium">
                Flightradar24
                <span className="ml-2 text-xs text-amber-400">Beta — coming soon</span>
              </span>
              <span className="block text-xs">Not wired up yet.</span>
            </span>
          </div>
        </div>

        {selectedProvider && (
          <div className="border border-slate-800 rounded-md p-4">
            <p className="text-xs text-slate-500 uppercase mb-2">How to get your {selectedProvider.label} key</p>
            <ol className="list-decimal list-inside space-y-1 text-sm text-slate-300 mb-3">
              {selectedProvider.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <a
              href={selectedProvider.signupUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 underline text-sm"
            >
              Open signup page →
            </a>
          </div>
        )}

        {provider !== 'none' && (
          <input
            type="password"
            className="w-full bg-slate-900 border border-slate-700 rounded-md px-3 py-2 text-sm"
            placeholder="API key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        )}

        <button
          type="submit"
          className="bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-4 py-2 text-sm font-medium"
        >
          Save
        </button>
        {saved && <span className="text-emerald-400 text-sm ml-3">Saved</span>}
      </form>
    </div>
  )
}

export default LiveDataSettings
