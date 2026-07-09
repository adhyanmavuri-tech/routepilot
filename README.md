# MSFS Route Finder

A companion app for Microsoft Flight Simulator 2024 that suggests real-world airline routes to fly,
tailored to the aircraft you own and the scenery you have installed — with live flight data, ATIS,
and automatic flight logging.

## Features

- **Route Finder** — browse real-world routes (66,000+, from OpenFlights/OurAirports), filterable by
  distance, destination region, a specific aircraft you own, and whether you have scenery installed
  at the destination.
- **My Aircraft** — maintain the list of aircraft you own; route matching accepts either ICAO or IATA
  type codes.
- **Live Data** (optional) — connect a free AeroDataBox account (or your own FlightAware AeroAPI key)
  to see what's actually flying a route today: airline, flight number, gate, live position, and a real
  photo of that exact aircraft's registration/livery via Planespotters.net.
- **ATIS** — generates a current, properly formatted ATIS broadcast for any route's departure/arrival
  airport from live METAR data — no setup or account needed.
- **Logbook** — auto-logs flights when MSFS is running and SimConnect detects a takeoff/landing;
  every entry (auto or manual) can be edited or deleted.
- **Scenery detection** — scans your Community folder (Steam or Microsoft Store install) for installed
  scenery, including add-ons managed through MSFS Addons Linker.

## Requirements

- Windows 10/11
- Microsoft Flight Simulator 2024 (Steam or Microsoft Store) for live SimConnect features — everything
  else works without the sim running

## Setup (development)

```
npm install
npm run seed   # builds the bundled route dataset (one-time)
npm run dev    # launches the app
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
- **FlightAware AeroAPI** — usage-based pricing, for users who already have access.

Nothing is billed to the app's developer — each user brings their own key if they want live data.

## Credits

- Route/airport data: [OpenFlights](https://github.com/jpatokal/openflights), [OurAirports](https://ourairports.com/data/)
- Live flight data: [AeroDataBox](https://aerodatabox.com/), [FlightAware AeroAPI](https://www.flightaware.com/aeroapi/)
- Aircraft photos: [Planespotters.net](https://www.planespotters.net/)
- ATIS/METAR: [atisgenerator.com](https://atisgenerator.com/) (vATC Suite)
- Sim integration: [node-simconnect](https://github.com/EvenAR/node-simconnect)
