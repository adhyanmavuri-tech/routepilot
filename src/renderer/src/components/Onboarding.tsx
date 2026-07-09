import { useState } from 'react'
import { LIVE_PROVIDERS } from '../providerInfo'
import type { LiveProviderId } from '../../../shared/types'

function Onboarding({ onDone }: { onDone: () => void }): JSX.Element {
  const [step, setStep] = useState<'choose' | 'setup'>('choose')
  const [selected, setSelected] = useState<LiveProviderId | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)

  const provider = LIVE_PROVIDERS.find((p) => p.id === selected)

  const skip = async (): Promise<void> => {
    setSaving(true)
    await window.api.settings.update({ onboardingComplete: true })
    onDone()
  }

  const finishWithProvider = async (): Promise<void> => {
    if (!selected) return
    setSaving(true)
    await window.api.settings.update({
      onboardingComplete: true,
      liveProvider: selected,
      apiKey
    })
    onDone()
  }

  return (
    <div className="fixed inset-0 bg-slate-950/95 flex items-center justify-center z-50 p-6">
      <div className="max-w-xl w-full border border-slate-800 rounded-lg bg-slate-900 p-6">
        {step === 'choose' && (
          <>
            <h2 className="text-xl font-semibold mb-1">Welcome to MSFS Route Finder</h2>
            <p className="text-slate-400 text-sm mb-6">
              Optionally connect a live flight-data provider to see current airline/aircraft info,
              gate, position, and livery photos on routes. You can skip this and set it up later in
              Live Data settings.
            </p>

            <div className="space-y-3 mb-6">
              {LIVE_PROVIDERS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelected(p.id)
                    setStep('setup')
                  }}
                  className="w-full text-left border border-slate-800 rounded-md p-4 hover:border-sky-600 transition-colors"
                >
                  <p className="font-medium">
                    {p.label}
                    {p.recommended && <span className="ml-2 text-xs text-emerald-400">Recommended</span>}
                    {p.experimental && <span className="ml-2 text-xs text-amber-400">Experimental</span>}
                  </p>
                  <p className="text-slate-400 text-xs mt-1">{p.summary}</p>
                </button>
              ))}
            </div>

            <button onClick={skip} disabled={saving} className="text-slate-500 hover:text-slate-400 text-sm">
              Skip for now
            </button>
          </>
        )}

        {step === 'setup' && provider && (
          <>
            <button
              onClick={() => setStep('choose')}
              className="text-sky-400 hover:text-sky-300 text-sm mb-4"
            >
              ← Back
            </button>
            <h2 className="text-xl font-semibold mb-1">{provider.label}</h2>
            <p className="text-slate-400 text-sm mb-4">{provider.summary}</p>

            <ol className="list-decimal list-inside space-y-1 text-sm text-slate-300 mb-4">
              {provider.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>

            <a
              href={provider.signupUrl}
              target="_blank"
              rel="noreferrer"
              className="text-sky-400 underline text-sm block mb-4"
            >
              Open signup page →
            </a>

            <input
              type="password"
              className="w-full bg-slate-950 border border-slate-700 rounded-md px-3 py-2 text-sm mb-4"
              placeholder="Paste your API key here"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />

            <div className="flex gap-3">
              <button
                onClick={finishWithProvider}
                disabled={saving || !apiKey.trim()}
                className="bg-sky-600 hover:bg-sky-500 transition-colors rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
              >
                Save and continue
              </button>
              <button onClick={skip} disabled={saving} className="text-slate-500 hover:text-slate-400 text-sm">
                Skip for now
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Onboarding
