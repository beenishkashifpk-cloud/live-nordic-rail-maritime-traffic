# NordRadar — Testing & Quality Assurance Report

**Last Verified:** 2026-12-04  
**Build Target:** React 19.3.1 + Vite 8.4.1 (`dist/`)

---

## 1. Automated Test Suite (`npm test` / Vitest 5.1.2)

- **Status:** PASSED (`7 test files`, `25 tests`, `0 failures`, duration `60.98s`)
- **Command:** `npm test` (`vitest run` in `vmThreads` pool)

| Test File | Tests | Scope Covered |
|---|---|---|
| `src/services/railwayService.test.js` | 7 | `Digitraffic-User` header, HTTP 429 `Retry-After` parsing, network `ApiError`, HTTP 500 error, empty `[]` handling, coordinate filtering, GraphQL enrichment, fingerprint generation |
| `src/services/maritimeService.test.js` | 4 | `shipType` & `navStat` decoders, GeoJSON normalization, `heading: 511` fallback to `cog`, invalid coordinate filtering, vessel enrichment, empty AIS payload |
| `src/hooks/useLivePolling.test.jsx` | 4 | Immediate start + `setInterval` ticks, fresh vs cached fingerprint diffing, overlap/duplicate request guard, HTTP 429 `Retry-After` `setTimeout` backoff & recovery, `visibilitychange` pause/resume, unmount `clearInterval`/`clearTimeout` cleanup |
| `src/utils/analytics.test.js` | 1 | Nordic geographic zone classification, regional train + vessel aggregation, computed telemetry insights |
| `src/components/TrafficMap.test.jsx` | 2 | Invalid coordinate exclusion, `Trains` / `Vessels` / `Moving Only` filters, dark CARTO vs light OpenStreetMap tile switching |
| `src/components/TrafficExplorerTable.test.jsx` | 1 | Search query filtering on trains & vessels, tab switching, empty search states |
| `src/App.test.jsx` | 6 | Full dashboard rail + maritime load, Vessels tab, Pause/Resume polling + toast notifications, skip-link accessibility, empty feed states, degraded state on partial API failure, dark/light theme toggle, KPI loading skeletons |

---

## 2. Linting & Static Checks (`npm run lint`)

- **Command:** `eslint .` (`eslint@10.16.0`)
- **Result:** PASSED (`0 errors`, `0 warnings`)

---

## 3. Production Build & Performance Bundle Check (`npm run build`)

- **Command:** `vite build` (`vite@8.4.1`)
- **Result:** PASSED in `10.00s` (0 chunk size warnings)
- **Code-Split Output (`dist/assets/`):**
  - `index.html`: `1.67 kB` (`0.75 kB` gzip)
  - `vendor-leaflet-*.css`: `15.09 kB` (`6.36 kB` gzip)
  - `index-*.css`: `16.06 kB` (`3.70 kB` gzip)
  - `index-*.js`: `50.41 kB` (`13.38 kB` gzip)
  - `vendor-leaflet-*.js`: `164.47 kB` (`48.44 kB` gzip)
  - `vendor-react-*.js`: `217.86 kB` (`69.31 kB` gzip)
  - `vendor-recharts-*.js`: `430.12 kB` (`121.30 kB` gzip)

---

## 4. Security & Secrets Audit

- Verified `git ls-files` contains zero `.env`, key, or `.pem` files.
- Scanned `src/` for hardcoded keys, tokens, `Bearer` strings, and `dangerouslySetInnerHTML`: **0 matches**.
- Digitraffic APIs require no authentication keys; only the non-PII `Digitraffic-User: NordRadar/1.0` header is transmitted.

---

## 5. Live Browser QA Verification

- **Preview Server:** Running locally on `http://127.0.0.1:4173/` (`vite preview`).
- **Automated Browser Subagent Status:** Blocked on `RESOURCE_EXHAUSTED (429)` during execution with model `flash`; awaiting user confirmation to retry with `inherit` or manual browser verification in the active preview tab.
