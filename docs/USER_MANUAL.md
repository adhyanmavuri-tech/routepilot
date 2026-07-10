# RoutePilot — User Manual

A companion app for Microsoft Flight Simulator 2024 that suggests real-world routes to fly, tailored
to the aircraft you own and the scenery you have installed — with optional live flight data, ATIS,
historical on-time stats, flight scheduling, and automatic flight logging.

Everything in this app runs locally on your PC. No account is required, no data is sent anywhere
except the optional third-party services described below (and only when you choose to use them).

---

## 1. Installation

1. Download `RoutePilot Setup.exe` from wherever you got the app (e.g. flightsim.to).
2. Run the installer. **Windows SmartScreen may show an "Unknown publisher" warning** — this is
   expected for an unsigned indie app, not a sign of a problem. Click **More info → Run anyway**.
3. Choose your install location (or accept the default) and finish the wizard.
4. Launch **RoutePilot** from the Desktop or Start Menu shortcut created during install.

You do not need Microsoft Flight Simulator open to use most of the app. It's only required for the
live SimConnect features (aircraft status, auto-logbook) described in Section 7.

---

## 2. First Launch

The first time you open the app, you'll see a **welcome screen** asking whether you want to set up
a live flight-data provider:

- **AeroDataBox (Recommended)** — free, no credit card required, ever. Good default for everyone.
- **FlightAware AeroAPI (Experimental)** — usage-based billing (not free), and this integration
  hasn't been verified against a live account. Only pick this if you already have FlightAware access
  and don't mind some uncertainty.
- **Skip for now** — the app is fully usable without live data; you can set this up later from
  **Live Data** in the nav bar.

If you pick a provider, the screen shows step-by-step signup instructions and a field to paste your
API key. Nothing is required here to use the core route finder.

---

## 3. Route Finder (Home Page)

The main screen lists real-world airline routes drawn from a bundled dataset (OpenFlights +
OurAirports — see Section 10 for a note on how current this data is).

**Filters available:**

| Filter | What it does |
|---|---|
| **From** | Free-text search on the departure airport's ICAO/IATA code, city, name, or country |
| **To** | Same free-text search, applied to the arrival airport instead |
| **Distance** | Short-haul (<500nm), Regional (500–1500nm), Long-haul (>1500nm), or Any |
| **Region** | Filter by destination continent (shown as full names, e.g. "Europe") |
| **Aircraft** | "Any aircraft", "Any of my aircraft" (see Section 4), or a specific aircraft you own |
| **Scenery** | "Only airports I have scenery for" (see Section 8) |

**From**/**To** match against multiple fields at once, so you can type an ICAO code (`KJFK`), an
IATA code (`JFK`), a city (`New York`), or a country (`United States`) — whichever you remember.
Both can be used together to search a specific city-pair (e.g. From "London", To "New York").

Routes matching your owned aircraft are tagged **matches your fleet**. If you have scenery for
either end of the route, it's tagged with **departure: has scenery**/**no scenery** and
**arrival: has scenery**/**no scenery** in green/red, so you can tell at a glance which end you're
covered for and which you're not — this only appears at all when at least one end has scenery
installed. Click any route to open its detail page.

---

## 4. My Aircraft

Add the aircraft you own so the app can filter routes and detect fleet matches.

- **Nickname**: whatever you want to call it (e.g. "PMDG 737-800")
- **Product**: optional, the developer/publisher name
- **ICAO type**: the aircraft's real-world type code. You can type either the formal ICAO code
  (e.g. `B738`) **or** the common shorthand (e.g. `738`) — the app normalizes either automatically.

Remove an aircraft any time with the **Remove** button next to its entry.

**Detect from Community folder**: click **Scan now** in the detection panel below your list to have
the app find installed payware/freeware aircraft automatically, reading each one's real-world ICAO
type straight out of its `aircraft.cfg` (the same file MSFS itself reads) rather than guessing from
the title. Each detected aircraft you don't already have gets an **Add** button. Livery-only packages
(repaints with no aircraft type of their own) won't show up here — only the underlying aircraft add-on
itself is detected.

---

## 5. Route Detail Page

Opening a route shows:

- **Departure / Arrival airport cards** — name, city, country, ICAO/IATA codes
- **Export to SimBrief** — next to the airline name, opens SimBrief's flight dispatch page in your
  browser with the departure/arrival airports and aircraft type already filled in (and airline/flight
  number too, once you've checked live flights for a specific one). You need to already be logged into
  SimBrief in your browser — the app never sees or handles your SimBrief login.
- **Schedule this route** — adds this route to your Schedule with a date/time and aircraft of your
  choosing (see Section 6).
- **Distance** in nautical miles
- **ATIS cards** (Departure and Arrival) — click **Check ATIS** to generate a live, properly
  formatted ATIS broadcast from current real-world weather (METAR) for that airport. Free, no setup
  needed, powered by [atisgenerator.com](https://atisgenerator.com).
- **Historical on-time performance** — shown automatically when available (currently **UK airports
  only** — about 25 major UK airports tracked by the UK Civil Aviation Authority). Shows % on-time,
  average delay, and cancellation rate from 2025 data. Hidden entirely for routes without UK CAA
  coverage.
- **Aircraft on this route (static dataset)** — the historical equipment types associated with this
  route in the bundled dataset. Note: this part of the dataset hasn't been updated since 2014 — it's
  useful for "is this route realistic for my aircraft" but not for "what's flying today." This section
  only shows up before you've checked live flights (or if a live check finds nothing) — once
  **Check live flights** (below) actually returns results, this stale 2014 section disappears
  entirely and is replaced by a **"Flying this route today (live)"** row showing the aircraft types
  genuinely operating the route right now, including whether one of them matches an aircraft you own.
- **Live flights** — click **Check live flights** to query your configured Live Data provider (see
  Section 2) for what's actually scheduled on this route right now, including:
  - Real flight number (e.g. "DL 975") — searchable on FlightAware, Flightradar24, or Google
  - Departure gate (when available)
  - Live in-flight position, altitude, speed, and climb/descend state (for currently airborne flights)
  - A **photo of the aircraft**: a real photo of that exact airframe's registration/livery via
    Planespotters.net when the flight has a reported registration; otherwise a representative photo
    of that airline's livery on that aircraft type via Wikimedia Commons (captioned as such, since
    it isn't the exact aircraft flying that flight)
  - A per-flight **Export to SimBrief** link using that exact flight's aircraft type, airline, and
    flight number when they can be confidently resolved.
  - A per-flight **Schedule** button — adds that specific flight to your Schedule (see Section 6),
    tagged with its airline and flight number so you can tell scheduled flights apart later.

  If you opened this route by clicking it while a specific aircraft was selected in the Route
  Finder's **Aircraft** filter, live flights are automatically filtered to just that aircraft type
  (shown as "Filtered to B738 (2 of 6 flights)" etc.) — click **Show all flights** to see every
  flight on the route regardless of type. If nothing matches, that's usually because the live
  provider describes the aircraft differently than expected, not because no such flight exists.

If no Live Data provider is configured, this section just explains how to set one up rather than
showing an error.

---

## 6. Schedule

The **Schedule** page is for planning flights you intend to fly — separate from the Logbook, which
only records flights you've already flown. It's laid out as an actual **month calendar grid**, like
Google Calendar's month view: use **‹ / ›** to move between months. Days with flights show a small
colored chip per flight (route code, e.g. "OERK→OMDB"); flown flights show dimmed and struck through.
Click any day to see its full flight list below the grid, with all the usual actions.

**Adding a flight to your schedule** — three ways:

- **+ Add flight** on the Schedule page itself — opens a form (From/To ICAO, aircraft, date/time)
  independent of browsing routes. After adding, the calendar jumps to that flight's month and selects
  its day so you see it immediately.
- **Schedule this route** — on any Route Detail page, click this button (near the top) to schedule
  the route in general.
- **Schedule** (per flight) — on a specific row under **Live flights** (Section 5), schedules that
  exact flight, tagged with its airline and flight number.

All three open the same small form: pick an **aircraft** from a dropdown of your owned aircraft (see
Section 4) — pre-filled automatically if one of them matches the route — or choose **Other** to type
a name that isn't in your owned list. Pick a date/time, then **Add to schedule**.

**Managing your schedule**:

- Click a day in the calendar to select it — its flights (if any) appear below with full details,
  time-sorted, each **editable** or **deletable**.
- **Mark flown** dims a flight in the calendar and marks it flown in the day list — it stays as a
  record rather than disappearing, and can be moved back to upcoming if you change your mind.
- **Jump to today** appears whenever you've navigated away from today's date, to get back quickly.
- Scheduling a flight doesn't create a Logbook entry, and marking one flown doesn't either — the two
  features are independent. If MSFS is connected and SimConnect detects the actual flight, that's
  still what creates the Logbook entry (Section 7).

---

## 7. SimConnect & Logbook

When Microsoft Flight Simulator is running, the app automatically connects via SimConnect (no setup
needed — it retries every 10 seconds until the sim is available). A status badge in the top-right of
the header shows:

- **MSFS not connected** (grey) — sim isn't running, or hasn't been detected yet
- **Aircraft name · near ICAO · in flight** (green) — connected, showing your current aircraft and
  nearest airport

**Auto-logging**: when the app detects you've taken off and later landed, it automatically creates a
**Logbook** entry with the departure/arrival airports, aircraft, and times. This detection is
debounced against brief bounces (e.g. a hard landing bounce won't create a false double-entry).

**Logbook page**: view all flights (auto-logged and manual). Every entry can be **edited** or
**deleted** — auto-logging is a convenience, not a permanent record, so you can always correct a
mis-detected flight or remove one you don't want tracked. You can also add flights manually using the
form at the top of the page (useful if you flew without MSFS's SimConnect enabled, or want to log a
flight from before you started using the app).

---

## 8. Scenery Detection

Go to the **Scenery** page to let the app detect your installed add-ons:

1. **Community folder**: auto-detected for both Steam and Microsoft Store installs. If detection
   fails (e.g. you moved your Community folder), enter the path manually.
2. **Addons Linker folders** (optional): if you use the popular Addons Linker tool to manage add-ons
   outside your Community folder, enter its library root(s) here — separate fields for your
   **aircraft** library and your **scenery** library, since many people keep those in different
   folders. Only fill in the ones you actually use.
3. **Orbx Central library folder** (optional): if you use Orbx Central to manage Orbx's own add-ons,
   enter its library folder here too.

   All three extra folders work the same way: they let the app also count add-ons you own but
   currently have **disabled** (marked "disabled" in the results) — normal Community-folder scanning
   only sees what's currently enabled/linked in.
4. Click **Scan now** to see every detected package, its type, and (for scenery) the airport ICAO
   code it was matched to.

**How airport name → ICAO matching works**: the app first looks for a 4-letter ICAO-style code in
the package's title (e.g. "KJFK - John F Kennedy Intl"). If none is found, it falls back to matching
the airport's city or name against the title (e.g. "FlyTampa - Vancouver" or "iniBuilds - Heathrow"),
preferring a more specific match (a full airport name) over a broader one (just the city). If a
title's wording could plausibly mean more than one airport — e.g. "Manchester" matches both
Manchester, UK and Manchester, NH — the app skips it rather than guess wrong, so that package just
won't count toward the Route Finder's scenery filter.

If the title gives no usable clue at all (e.g. FlyTampa's Toronto package is titled just "Toronto",
which is ambiguous between CYYZ and CYTZ), the app has one more fallback for scenery packages
specifically: it reads the package's own file listing and looks for a 4-letter code that shows up
consistently across many of the package's own files — real scenery packages tend to bake their
target airport's code into dozens or hundreds of internal filenames (textures, object names, version
files) even when the listing title doesn't mention it. This only kicks in when a code recurs enough
times to be clearly deliberate, not a coincidental one-off match.

---

## 9. Live Data Providers

Configured from the **Live Data** page (same options as the first-launch screen in Section 2). You
can change your provider or update your API key here any time.

| Provider | Cost | Notes |
|---|---|---|
| **AeroDataBox** | Free, 600 requests/month, no card ever | Recommended default |
| **FlightAware AeroAPI** | Usage-based billing | Experimental — best-effort integration, not verified against a live account |
| **Flightradar24** | — | Beta — not yet available ("coming soon") |

Nothing is billed to the app's developer for your usage — each provider is entirely your own account
and your own key, stored only on your machine.

**API quota**: for AeroDataBox, both the Live Data page and every route's "Check live flights"
section show your remaining monthly units (e.g. "574 of 600"), read directly from AeroDataBox's own
response headers each time you check — not estimated locally, so it stays accurate even if you've
used the same key elsewhere. It turns amber once you're down to under 10% remaining. This isn't
available for FlightAware, which doesn't report quota the same way.

---

## 10. Data Sources & Their Limitations

Being upfront about what's under the hood:

- **Route/airport data**: [OpenFlights](https://github.com/jpatokal/openflights) +
  [OurAirports](https://ourairports.com/data/). Airport locations/codes are accurate and stable, but
  the airline/aircraft-type associations for each route are a **2014 snapshot** — treat them as
  "is this a realistic route/distance for this aircraft," not "who flies it today."
- **Live flight data**: only as current as your configured provider (Section 9), and only fetched
  when you click "Check live flights" — it's a snapshot at that moment, not a continuously refreshing
  feed (to stay within free-tier rate limits). Codeshares (the same physical flight sold under
  multiple airlines' own flight numbers) are filtered down to just the airline actually operating the
  aircraft, so you won't see the same flight double-listed under two different airlines.
- **ATIS**: generated live from real METAR data via atisgenerator.com, a free third-party service
  with no official affiliation to any aviation authority.
- **Historical on-time stats**: UK Civil Aviation Authority data only, for ~25 major UK airports, from
  2025. Not available for non-UK routes.
- **Aircraft photos**: real photos of the exact registration flying that route, via Planespotters.net
  — not available for every registration, and depends on the live provider returning a registration
  at all. When no registration is available, falls back to a representative photo of that airline's
  livery on that aircraft type via Wikimedia Commons (CC BY-SA licensed, photographer credited) — this
  is not the exact aircraft on that flight, and the app labels it as such.
- **SimBrief export**: only fills in what the app can confidently resolve (airports always; aircraft
  type and airline/flight number when recognized) — anything it can't confidently identify is left
  blank for you to fill in on SimBrief's own page, rather than guessed.
- **Scenery matching**: best-effort ICAO-code or airport name/city matching in package titles
  (Section 8) — ambiguous titles are skipped rather than guessed.
- **Aircraft detection**: reads the real ICAO type designator out of each installed aircraft's own
  `aircraft.cfg` (Section 4), so it's exact when it finds one — it just won't find one for livery-only
  packages.

None of these limitations are bugs — they're the honest boundaries of free/public data sources this
app was built on.

---

## 11. Troubleshooting

**The app window opened but is blank.**
Try closing and reopening it. If it persists, there may be a rendering issue — check for a Windows
graphics driver update.

**SimConnect never shows "Connected" even though MSFS is running.**
Make sure MSFS has fully finished loading to a flight (not just the main menu). The app retries the
connection every 10 seconds, so give it a few tries. SimConnect must be enabled in MSFS's own
general options (it is by default).

**"Check live flights" or "Check ATIS" does nothing / shows an error.**
- For live flights: confirm you've selected a provider and saved a valid API key in **Live Data**.
- For quieter routes/airports, an empty result is often correct — not every route has a flight
  scheduled in the current lookup window, and not every airport reports fresh METAR data.
- If you see an actual error message (not just an empty result), the free-tier quota may be
  exhausted for the month, or the API key may be invalid — check your provider's dashboard.

**Scenery scan finds nothing / misses my Community folder.**
Enter your Community folder path manually in **Scenery** settings — the path differs between Steam
and Microsoft Store installs, and can be relocated by the sim itself.

**Nothing happens when I open the app a second time.**
That's expected — the app only allows one running copy at a time. Launching it again (desktop icon,
Start Menu, etc.) while it's already running just brings the existing window to the front instead of
opening a confusing second copy that would share the same data files.

---

## 12. Privacy

- All your data (aircraft list, logbook, schedule, settings, cached photos) is stored locally in a
  JSON file under `%APPDATA%\routepilot\` — nothing is uploaded anywhere.
- The only network requests this app makes are: (a) to your chosen Live Data provider, if configured,
  (b) to atisgenerator.com when you click "Check ATIS", (c) to Planespotters.net for livery photos,
  and (d) to Wikimedia Commons for a representative photo when no registration is available. The core
  route/airport dataset is bundled with the app itself, not fetched live.
- No analytics, telemetry, or tracking of any kind.

---

## 13. About & Housekeeping

The **About** page (in the nav bar) shows your installed version, full credits for every third-party
data source and service this app uses, and a few maintenance actions:

- **Open data folder** — jumps straight to `%APPDATA%\routepilot\` in File Explorer.
- **Clear cached photos & API quota** — deletes the cached Planespotters and Wikimedia Commons photo
  lookups and the remembered API quota reading. Neither your aircraft list, logbook, schedule, nor
  settings are affected.
- **Replay first-launch setup** — brings back the welcome screen from Section 2, in case you want
  to reconsider your Live Data provider choice.
- **Delete all app data** (Danger zone) — permanently deletes your aircraft list, logbook, schedule,
  settings, and all cached data, then restarts the app to a completely fresh state. Requires an
  explicit second confirmation click since this cannot be undone.

---

## 14. Reporting a Bug

Found something broken? Email **adhyan.mavuri@gmail.com** with the fields below filled in. This
isn't a formal support system — it's one person's inbox — but a report shaped like this is far more
likely to actually get fixed than "it doesn't work":

```
Subject: [Bug] <one-line summary>

App version:        (see the About page)
Windows version:     e.g. Windows 11 23H2
Live Data provider:   AeroDataBox / FlightAware / None

What happened:


What you expected instead:


Steps to reproduce:
1.
2.
3.

Screenshot or error message (if any):

```

Attach a screenshot whenever the bug is visual — it's usually worth more than a paragraph of
description.
