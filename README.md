# NORDRADAR

**Live Nordic Rail & Maritime Traffic Intelligence Dashboard**

NordRadar is a single-page, real-time transportation telemetry dashboard built with React 19, Vite, Leaflet, and Recharts. It monitors live railway GPS positions across Finland and maritime AIS vessel traffic across the Baltic Sea using genuinely free, key-less open APIs from Fintraffic's **Digitraffic** platform.

---

## Project Objectives

- Consume genuinely free, non-weather, live-changing external REST and GraphQL APIs directly in the browser without static datasets or dummy data.
- Demonstrate asynchronous JavaScript (`fetch()`, Promises, `async/await`, `AbortController`, `setInterval()`, `setTimeout()`, `clearInterval()`).
- Respect upstream rate limits and genuine data cadences (~3s railway GPS polling vs. ~60s maritime AIS polling) while distinguishing **fresh updates** from **unchanged cached responses**.
- Present actionable transportation intelligence via interactive geospatial mapping, speed distributions, regional corridor breakdowns, and live poll delta feeds.

---

## Key Features

- **Live Railway Intelligence:** Real-time train positions, velocities (`km/h`), train numbers, categories (`Long-distance`, `Commuter`, `Cargo`, etc.), operator codes, and moving/stationary KPIs.
- **Live Maritime AIS Intelligence:** Baltic Sea vessel coordinates, Speed Over Ground (`knots`), Course Over Ground / heading (with `511` sentinel fallback), navigation status, decoded AIS ship types, and destination tracking.
- **Freshness & Rate-Limit Engine:** Independent Rail (`3s`) and Maritime (`60s`) pollers with overlap prevention, payload fingerprinting (`Fresh / Polls` counters), HTTP `429` `Retry-After` backoff, and automatic pause/resume on `document.visibilitychange`.
- **Interactive Leaflet Radar Map:** Canvas-rendered `CircleMarker` layers (`preferCanvas`), unit popups, `Trains` / `Vessels` / `Moving Only` filters, Nordic region fly-to presets, and theme-aware tiles (CARTO Dark / OpenStreetMap Light).
- **Analytics & Live Telemetry Feed:** Recharts speed histograms (`km/h` and `knots`), grouped regional Nordic corridor chart, live computed insights, searchable unit explorer table, and dark/light theme toggle.

---

## Technology Stack

- **Frontend:** React 19, Vite 8, JavaScript ES6+, HTML5, CSS3 (custom design tokens)
- **Mapping:** Leaflet (`1.9.4`) & React-Leaflet (`5.0.0`)
- **Charts & Icons:** Recharts (`3.11.3`), Lucide React (`1.87.0`)
- **Testing & Quality:** Vitest (`5.1.2`), React Testing Library (`16.3.3`), ESLint (`10.16.0`)
- **Deployment Target:** Vercel (static Vite SPA)

---

## Architecture Overview

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for the full module diagram and data-flow design:

- `src/services/` — `digitrafficClient.js`, `railwayService.js`, `maritimeService.js`
- `src/hooks/` — `useLivePolling.js` (generic timer/abort/backoff engine), `useNordRadarData.js`
- `src/utils/` — `analytics.js`, `formatters.js`, `shipTypes.js`
- `src/components/` — `Header`, `FreshnessBar`, `KpiStrip`, `TrafficMap`, `RailSummaryPanel`, `SeaSummaryPanel`, `InsightsSection`, `ActivityFeed`, `TrafficExplorerTable`, `ToastStack`, `Footer`
- `docs/` — Feasibility audit, testing report, architecture, API docs, presentation guide, and progress log

---

## API Sources

All live data originates from **Fintraffic / Digitraffic** (`https://www.digitraffic.fi/`):

- **Railway Live GPS:** `GET https://rata.digitraffic.fi/api/v1/train-locations/latest/`
- **Railway Live Metadata:** `POST https://rata.digitraffic.fi/api/v2/graphql/graphql` (`currentlyRunningTrains`)
- **Maritime AIS Locations:** `GET https://meri.digitraffic.fi/api/ais/v1/locations?from=<epoch_ms>`
- **Maritime Vessel Metadata:** `GET https://meri.digitraffic.fi/api/ais/v1/vessels`

Full endpoint schemas and verified headers are documented in [docs/API_DOCUMENTATION.md](./docs/API_DOCUMENTATION.md) and [docs/API_FEASIBILITY.md](./docs/API_FEASIBILITY.md).

---

## Live Polling & API Limitations

- **Polling vs. Freshness:** Railway GPS responses carry `Cache-Control: max-age=5` and advance roughly every 4–10 seconds; polling every `3s` (~20 req/min) checks promptly while `Fresh / Polls` counters truthfully label identical cached polls as `Cached (no change)`. Maritime AIS refreshes roughly once per minute (`max-age=60`), so it polls every `60s` (~1 req/min).
- **Rate Limits:** Documented baseline is `60 req/min/IP` without `Digitraffic-User` (higher when identified). NordRadar sends `Digitraffic-User: NordRadar/1.0`, pauses when the tab is hidden, prevents overlapping requests, and honors HTTP `429` `Retry-After` headers.
- **Regional Scope:** Coverage reflects Finland's railway network and Baltic AIS receivers.
- **No Weather APIs:** Strictly compliant; zero weather APIs or static datasets are used as primary sources.

---

## Screenshots

> Live browser screenshots can be captured from the deployed Vercel URL or local preview (`http://127.0.0.1:4173/`) and placed under `docs/screenshots/`. Automated headless browser capture in this environment was skipped after the browser subagent hit a `429` quota limit.
<img width="1339" height="648" alt="image" src="https://github.com/user-attachments/assets/099d2d7c-7733-4369-b57c-1c62131d9377" /><br>
<img width="1336" height="653" alt="image" src="https://github.com/user-attachments/assets/b2133038-cd1a-4669-97bd-91745bd5463c" /><br>
<img width="1318" height="644" alt="image" src="https://github.com/user-attachments/assets/8c0a5afe-32e2-4abd-8af6-91731ff61157" /><br>
<img width="1249" height="635" alt="image" src="https://github.com/user-attachments/assets/b35a0302-4a1a-4187-99b1-f2eea1338bc7" />

---

## Installation & Local Development

```bash
# 1. Clone repository
git clone https://github.com/beenishkashifpk-cloud/live-nordic-rail-maritime-traffic.git
cd live-nordic-rail-maritime-traffic

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev
```

*No `.env` file or API keys are required.*

### Available Scripts

- `npm run dev` — Launch Vite dev server with hot reload
- `npm run build` — Build optimized, code-split production bundle into `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — Run ESLint across all JavaScript/JSX files
- `npm test` — Run the Vitest unit & integration test suite

---

## Testing

```bash
npm test
npm run lint
npm run build
```

Latest verified test run: **7 test files, 25 tests passed** (`0` lint errors). See [docs/TESTING.md](./docs/TESTING.md) for full test coverage and scenario breakdown.

---

## Deployment

- **Live Production Dashboard:** https://live-nordic-rail-maritime-traffic.vercel.app/
- **Repository:** https://github.com/beenishkashifpk-cloud/live_Nordic_Rail_MaritimeTraffic-Intelligence
- **Vercel Account:** https://vercel.com/beenishkashifpk-6573

---

## Future Improvements

- Optional station-board drill-down panel (`/api/v1/live-trains/station/{code}`) for live arrival/departure boards.
- Optional historical trail breadcrumbs for selected trains or vessels across polling cycles.
- Automated Playwright end-to-end visual regression tests in CI.

---

## Attribution & Licensing

- **Traffic Telemetry:** `Source: Fintraffic / digitraffic.fi, license CC 4.0 BY` ([Digitraffic Terms](https://www.digitraffic.fi/en/support/instructions/))
- **Map Basemaps:** `© OpenStreetMap contributors` and `© CARTO`
- **Presentation Guide:** [docs/PRESENTATION_GUIDE.md](./docs/PRESENTATION_GUIDE.md) (English + Roman Urdu viva prep)
