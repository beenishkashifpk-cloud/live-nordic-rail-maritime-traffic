# NordRadar — Digitraffic API Documentation

**Provider:** Fintraffic / Digitraffic (`https://www.digitraffic.fi/`)  
**License:** CC BY 4.0 (`Source: Fintraffic / digitraffic.fi, license CC 4.0 BY`)  
**Authentication:** None required (no API keys or secrets).

---

## 1. Request Headers & Rate-Limit Rules

- `Digitraffic-User: NordRadar/1.0` — Non-PII application identifier recommended by Fintraffic; verified to pass CORS `OPTIONS` preflight.
- `Accept: application/json`
- `Accept-Encoding: gzip` — Sent automatically by browsers (Digitraffic rejects non-compressed requests with HTTP `406`).
- **Rate-Limit Baseline:** 60 requests/min per IP without `Digitraffic-User` (higher when identified). NordRadar targets **~22 req/min** in steady state:
  - Rail GPS (`3s` interval) = `20 req/min`
  - Rail GraphQL metadata (`10m` TTL) = `0.1 req/min`
  - Maritime AIS (`60s` interval) = `1 req/min`
  - Maritime vessel metadata (`10m` TTL) = `0.1 req/min`

---

## 2. Endpoints Consumed

### A. Railway Live GPS Positions
- **Endpoint:** `GET https://rata.digitraffic.fi/api/v1/train-locations/latest/`
- **Cache-Control:** `max-age=5, public` (`Access-Control-Allow-Origin: *`)
- **Fields Used:** `trainNumber`, `departureDate`, `timestamp`, `speed` (km/h), `accuracy`, `isGpsLocation`, `location.coordinates` (`[lon, lat]`).

### B. Railway Live Metadata (GraphQL)
- **Endpoint:** `POST https://rata.digitraffic.fi/api/v2/graphql/graphql`
- **Body:** `{ "query": "{ currentlyRunningTrains { trainNumber departureDate commuterLineid trainType { name trainCategory { name } } operator { shortCode } } }" }`
- **Purpose:** Enriches GPS coordinates with train category (`Long-distance`, `Commuter`, `Cargo`, `Locomotive`, `Shunting`), `trainType`, `commuterLineid`, and `operator.shortCode`.

### C. Maritime AIS Positions
- **Endpoint:** `GET https://meri.digitraffic.fi/api/ais/v1/locations?from=<epoch_ms>`
- **Cache-Control:** `max-age=60` (`Access-Control-Allow-Origin: *`)
- **Fields Used:** `dataUpdatedTime`, `mmsi`, `geometry.coordinates` (`[lon, lat]`), `properties.sog` (knots), `properties.cog`, `properties.heading` (`511` treated as unavailable and falls back to `cog`), `properties.navStat`, `properties.timestampExternal`.

### D. Maritime Vessel Registry
- **Endpoint:** `GET https://meri.digitraffic.fi/api/ais/v1/vessels`
- **Fields Used:** `mmsi`, `name`, `shipType` (AIS numeric code decoded into Cargo/Tanker/Passenger/etc.), `destination`, `callSign`, `imo`.

---

## 3. Error Handling (`src/services/digitrafficClient.js`)

| Condition | Handling |
|---|---|
| `HTTP 429` | Throws `ApiError` (`code: 'RATE_LIMITED'`), parses numeric or HTTP-date `Retry-After`, schedules `setTimeout` backoff up to `120s`. |
| `HTTP 5xx / 4xx` | Throws `ApiError` (`code: 'HTTP_ERROR'`), triggers exponential backoff and displays alert banner with manual `Retry`. |
| Network Failure | Throws `ApiError` (`code: 'NETWORK_ERROR'`), preserves last valid map/KPI data while displaying alert. |
| Timeout (`12s`) | `AbortController` aborts hung request and throws `ApiError` (`code: 'TIMEOUT'`). |
| Invalid Coordinates | Filtered out in `normalizeTrainLocations`, `normalizeVesselLocations`, and `TrafficMap`. |
