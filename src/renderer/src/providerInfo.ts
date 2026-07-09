import type { LiveProviderId } from '../../shared/types'

export interface ProviderInfo {
  id: LiveProviderId
  label: string
  recommended?: boolean
  experimental?: boolean
  summary: string
  steps: string[]
  signupUrl: string
}

export const LIVE_PROVIDERS: ProviderInfo[] = [
  {
    id: 'aerodatabox',
    label: 'AeroDataBox',
    recommended: true,
    summary: 'Free Basic plan via RapidAPI — 600 requests/month, no card required, ever.',
    steps: [
      'Go to rapidapi.com and create a free account',
      'Search for "AeroDataBox" in the API marketplace',
      'Open the Pricing tab and subscribe to the Basic ($0/mo) plan — no payment method needed',
      "Open any endpoint's \"Code Snippets\" panel and copy your X-RapidAPI-Key value",
      'Paste it below and save'
    ],
    signupUrl: 'https://rapidapi.com/aedbx-aedbx/api/aerodatabox'
  },
  {
    id: 'flightaware',
    label: 'FlightAware AeroAPI',
    experimental: true,
    summary:
      'Experimental, unverified — usage-based billing (no permanent free tier). Best for users who already have an AeroAPI account and don\'t mind an integration that hasn\'t been confirmed against a live key.',
    steps: [
      'Go to flightaware.com and create an account',
      'Visit the AeroAPI developer portal and follow their sign-up flow for API access',
      'Add a payment method if prompted — this is a paid, usage-based API',
      'Copy your API key from your account dashboard',
      'Paste it below and save'
    ],
    signupUrl: 'https://www.flightaware.com/aeroapi/portal/'
  }
]
