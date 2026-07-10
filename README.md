# RoutePilot

A companion app for Microsoft Flight Simulator 2024 that suggests real-world airline routes to fly,
tailored to the aircraft you own and the scenery you have installed — with live flight data, ATIS,
historical on-time stats, flight scheduling, and automatic flight logging.

## Features

- **Route Finder** — browse real-world routes (66,000+, from OpenFlights/OurAirports), filterable by
  distance, destination region (full names, e.g. "North America" not "NA"), a specific departure
  and/or arrival airport/city/country, a specific aircraft you own, and whether you have scenery
  installed at the destination.
- **My Aircraft** — maintain the list of aircraft you own; route matching accepts either ICAO or IATA
  type codes. Can also auto-detect installed aircraft from your Community folder (and any configured
  Addons Linker or Orbx Central library folders) by reading each one's real-world ICAO type straight
  from its `aircraft.cfg`, with one-click add.
- **Live Data** (optional) — connect a free AeroDataBox account (or your own FlightAware AeroAPI key)
  to see what's actually flying a route today: airline, flight number, gate, live position, and a
  photo of the aircraft — the exact registration/livery via Planespotters.net when reported, or a
  representative photo of that airline's livery on that aircraft type via Wikimedia Commons otherwise.
- **Schedule** — plan flights you intend to fly on an actual month calendar, either generally for a
  route or for one specific live flight. Independent of the Logbook, which only records flights
  you've already flown.
- **ATIS** — generates a current, properly formatted ATIS broadcast for any route's departure/arrival
  airport from live METAR data — no setup or account needed.
- **Historical on-time performance** — real % on-time, average delay, and cancellation rate for UK
  routes, from UK Civil Aviation Authority data.
- **SimBrief export** — one click opens SimBrief's flight dispatch page prefilled with the route's
  departure/arrival airports and aircraft type (and airline/flight number when a live flight is
  selected), using your own logged-in SimBrief session in your browser.
- **Logbook** — auto-logs flights when MSFS is running and SimConnect detects a takeoff/landing;
  every entry (auto or manual) can be edited or deleted.
- **Scenery detection** — scans your Community folder (Steam or Microsoft Store install) for installed
  scenery, including add-ons managed through MSFS Addons Linker or Orbx Central (separate optional
  library-folder settings for each). Matches packages to an airport by ICAO code first, falling back
  to the airport's city/name (e.g. a package titled just "Heathrow" or "Vancouver") when no code is
  present in the title.

See [docs/USER_MANUAL.md](docs/USER_MANUAL.md) for the full user guide, including troubleshooting and
how to report a bug.

## Requirements

- Windows 10/11
- Microsoft Flight Simulator 2024 (Steam or Microsoft Store) for live SimConnect features — everything
  else works without the sim running

## Installing

Download the latest `RoutePilot Setup.exe` from the [Releases](../../releases) page (or wherever you
got it, e.g. flightsim.to) and run it. Windows SmartScreen may show an "Unknown publisher" warning on
first run — that's expected for an unsigned indie app, not a sign of a problem; click **More info →
Run anyway**.

## Setup (development)

```
npm install
npm run seed         # builds the bundled route dataset (one-time)
npm run seed:uk-caa   # builds the UK CAA on-time-stats dataset (one-time, optional)
npm run dev            # launches the app
```

## Building an installer

```
npm run dist:win
```

Requires Windows Developer Mode enabled (Settings → Privacy & Security → For developers) so
electron-builder can create the NSIS installer.

## Optional live data providers

Live flight lookups are opt-in and configured per-install in **Live Data** settings:

- **AeroDataBox** — free tier (600 units/month) via [RapidAPI](https://rapidapi.com/aedbx-aedbx/api/aerodatabox), no payment method required.
- **FlightAware AeroAPI** — usage-based pricing, for users who already have access. Marked
  experimental in-app since its response format hasn't been verified against a live account.

Nothing is billed to the app's developer — each user brings their own key if they want live data.

## Privacy

Everything runs locally. No account, no telemetry. See
[docs/USER_MANUAL.md, Section 12](docs/USER_MANUAL.md#12-privacy) for exactly what leaves your PC and
when.

## License

Code is licensed under the [MIT License](LICENSE).

The bundled route/airport dataset is built from third-party data with its own license terms — see the
[LICENSE](LICENSE) file for details. In short: OpenFlights data is under the Open Database License
(share-alike, satisfied by this repository being open source), and OurAirports data is public domain.

## Credits

- Route/airport data: [OpenFlights](https://github.com/jpatokal/openflights), [OurAirports](https://ourairports.com/data/)
- Historical on-time stats: [UK Civil Aviation Authority](https://www.caa.co.uk/data-and-analysis/uk-aviation-market/flight-reliability/punctuality-statistics/)
- Live flight data: [AeroDataBox](https://aerodatabox.com/), [FlightAware AeroAPI](https://www.flightaware.com/aeroapi/)
- Aircraft photos: [Planespotters.net](https://www.planespotters.net/), [Wikimedia Commons](https://commons.wikimedia.org/) (CC BY-SA, photographer credited in-app)
- ATIS/METAR: [atisgenerator.com](https://atisgenerator.com/) (vATC Suite)
- Flight plan export: [SimBrief](https://www.simbrief.com/)
- Sim integration: [node-simconnect](https://github.com/EvenAR/node-simconnect)
