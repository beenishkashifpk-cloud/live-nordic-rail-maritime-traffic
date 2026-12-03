# NordRadar — Digitraffic API Feasibility Report

**Audit Date:** 2026-12-03 / 2026-12-04  
**Provider:** Fintraffic / Digitraffic (`https://www.digitraffic.fi/`)  
**License:** CC BY 4.0 (`Source: Fintraffic / digitraffic.fi, license CC 4.0 BY`)  
**Weather APIs:** None used (compliant with assignment prohibition).

---

## 1. Confirmed Endpoints & Live Verification

All endpoints were tested live with `Origin: https://nordradar.vercel.app` and `Digitraffic-User: NordRadar/0.1`.

| Module | Endpoint | Method | Verified Status | Cache-Control | CORS (`ACAO`) | Purpose |
|---|---|---|---|---|---|---|
| **Railway GPS** | `https://rata.digitraffic.fi/api/v1/train-locations/latest/` | `GET` | `200` (~2.8 KB–3.2 KB gzipped, 145–169 trains) | `max-age=5, public` | `*` | Live train coordinates, speed (km/h), `trainNumber`, `departureDate`, `timestamp` |
| **Railway Metadata (Live)** | `https://rata.digitraffic.fi/api/v2/graphql/graphql` | `POST` | `200` (small JSON) | `max-age=5, public` | `*` | Maps `trainNumber` → `trainType.name`, `trainCategory.name`, `commuterLineid`, `operator.shortCode` |
| **Railway Stations** | `https://rata.digitraffic.fi/api/v1/metadata/stations` | `GET` | `200` | `max-age=600, public` | `*` | Station coordinates, names, `stationShortCode`, `passengerTraffic` |
| **Railway Categories / Types** | `https://rata.digitraffic.fi/api/v1/metadata/train-categories` & `train-types` | `GET` | `200` | `max-age=600, public` | `*` | Reference categories (`Long-distance`, `Commuter`, `Cargo`, `Locomotive`, `Shunting`, `On-track machines`, `Test drive`) |
| **Maritime AIS Locations** | `https://meri.digitraffic.fi/api/ais/v1/locations?from=<epoch_ms>` | `GET` | `200` (~982–994 vessels) | `max-age=60` | `*` | GeoJSON FeatureCollection with `dataUpdatedTime`, `mmsi`, `sog` (knots), `cog`, `heading`, `navStat`, `rot`, `timestampExternal` |
| **Maritime Vessel Metadata** | `https://meri.digitraffic.fi/api/ais/v1/vessels` | `GET` | `200` (~876–878 vessels) | `ETag` present | `*` | Maps `mmsi` → `name`, `shipType` (AIS code), `destination`, `callSign`, `imo`, `draught` |

### Map Tile Providers Checked
- **CARTO Dark (`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png`):** Verified `200 image/png`. Attribution required: `© OpenStreetMap contributors © CARTO` (free for non-commercial/teaching use up to 5M tiles/month; note CARTO terms for production keys if ever needed).
- **OpenStreetMap (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`):** Verified `200 image/png` (available for Light theme toggle).
- **Stadia Maps:** Returned `401` without API key — **excluded**.

---

## 2. Verified Data Fields

### Train Location (`train-locations/latest/`)
- `trainNumber` (number), `departureDate` (ISO date), `timestamp` (ISO UTC), `speed` (km/h), `accuracy` (number), `isGpsLocation` (boolean), `location.coordinates` (`[lon, lat]`).
- Observed live speeds: `0–166 km/h` (average ~52 km/h).

### Vessel AIS (`ais/v1/locations` + `ais/v1/vessels`)
- `dataUpdatedTime` (ISO UTC), `mmsi` (number), `geometry.coordinates` (`[lon, lat]`), `properties.sog` (speed over ground, knots), `properties.cog` (course over ground, degrees), `properties.heading` (`511` = not available), `properties.navStat` (0 = underway using engine, 1 = anchored, 5 = moored, etc.), `properties.timestampExternal` (epoch ms).
- Vessel metadata: `name`, `shipType` (e.g., 70–79 Cargo, 80–89 Tanker, 60–69 Passenger, 50–59 Special craft, 30–39 Fishing/Towing), `destination`.

---

## 3. Rate Limits, Caching & Freshness Budget

- **Authentication:** None required (no API key, no secrets to expose).
- **Mandatory/Recommended Headers:**
  - `Accept-Encoding: gzip` (sent automatically by browsers; mandatory on Digitraffic — missing it returns `406`).
  - `Digitraffic-User: NordRadar/1.0` (non-PII identifier; increases trust/allowance; CORS preflight explicitly allows `Digitraffic-User`).
- **Documented Rate Limit (without `Digitraffic-User`):** 60 requests/min/IP on general and V1 marine endpoints; 30 requests/min/IP on infra/jeti. Higher when `Digitraffic-User` is set (exact raised cap unpublished).
- **Measured Freshness:**
  - **Railway GPS:** `Cache-Control: max-age=5`. Over 8 polls at ~3–4 s intervals, newest GPS timestamp advanced every **~4–10 seconds**. Polling every **3 seconds** (20 req/min) is well within limits and detects unchanged vs. fresh responses accurately.
  - **Maritime AIS:** `Cache-Control: max-age=60`. `dataUpdatedTime` refreshed approximately **once per minute**. Polling every **60 seconds** (1 req/min) respects both the cache and real update cadence.
  - **GraphQL Running Trains Metadata:** Polled every **60 seconds** (1 req/min) to enrich train numbers with category/type/operator.
  - **Static Reference Metadata (stations, vessels):** Cached in memory on startup and refreshed every **10 minutes** (0.1 req/min).
- **Total Steady-State Request Budget:** ~**22 requests/minute** (well below the 60 req/min unauthenticated floor).

---

## 4. Identified Technical Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| **Maritime data refreshes ~60 s, not 3 s** | Users might assume ships update every 3 s | Display independent freshness badges and countdown/status per module (`Rail: ~3s poll / 5s cache`, `Sea: 60s poll / 60s cache`). |
| **3 s rail poll often sees cached/identical timestamps** | Could misrepresent unchanged polls as new data | Compare `max(timestamp)` and payload digest across polls; track `Polls` vs `Fresh Updates` counters explicitly. |
| **HTTP 429 / shared campus IP** | Multiple students on one IP share rate limit | Implement `AbortController`, exponential backoff respecting `Retry-After`, and pause/slow polling when `document.visibilityState === 'hidden'`. |
| **AIS `heading: 511` & stale vessels** | Invalid marker rotation or 24h-old moored ships | Treat `heading === 511` as unavailable (fall back to `cog` or unrotated dot); filter AIS `from` to recent window or badge stale timestamps. |
| **Attribute/License compliance** | CC BY 4.0 & map tile terms | Include persistent footer attribution for Fintraffic / Digitraffic (CC BY 4.0), OpenStreetMap contributors, and CARTO. |
| **Direct browser CORS edge cases** | Custom header preflight | Already verified `OPTIONS` preflight returns `Access-Control-Allow-Headers: ..., Digitraffic-User`. Re-verify in real browser during Chunk 4/5/10. |
