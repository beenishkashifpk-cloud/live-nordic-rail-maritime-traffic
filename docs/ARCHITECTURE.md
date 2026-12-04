# NordRadar — System Architecture

## 1. Architectural Goals

NordRadar is designed as a single-page, zero-backend transportation telemetry dashboard that fetches real-time open railway and maritime feeds directly in the browser while strictly respecting upstream cache headers, rate limits, and UI responsiveness.

```
+-------------------------------------------------------------------+
|                     React 19 UI Layer (src/components/)           |
|  Header | FreshnessBar | KpiStrip | TrafficMap | Charts | Tables  |
+---------------------------------+---------------------------------+
                                  ^
                                  | Memoized derived analytics
+---------------------------------+---------------------------------+
|                Orchestration & Polling (src/hooks/)               |
|  useNordRadarData  --->  useLivePolling (Rail 3s)                 |
|                    --->  useLivePolling (Sea 60s)                 |
|  * setInterval / setTimeout / clearInterval / AbortController     |
|  * Overlap guard, fingerprint diffing, 429 Retry-After backoff    |
|  * document.visibilitychange auto-pause/resume                    |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                  API & Domain Services (src/services/)            |
|  digitrafficClient.js  (fetch + Digitraffic-User + timeout + 429) |
|  railwayService.js     (train-locations/latest + GraphQL meta)    |
|  maritimeService.js    (ais/v1/locations + ais/v1/vessels)        |
+-------------------------------------------------------------------+
```

## 2. Folder Structure

- `src/services/` — HTTP transport, error normalization (`ApiError`), and payload normalizers.
- `src/hooks/` — Reusable timer/abort polling hook (`useLivePolling.js`) and dual-feed coordinator (`useNordRadarData.js`).
- `src/utils/` — Pure deterministic functions (`analytics.js`, `formatters.js`, `shipTypes.js`).
- `src/components/` — Presentation and visualization modules wrapped in `React.memo` where heavy charts/maps render.
- `src/styles/` — CSS custom properties (`tokens.css`) and responsive control-room layout (`global.css`).
- `docs/` — Feasibility audit, testing report, architecture, API reference, presentation guide, and progress log.

## 3. Data Freshness & Re-render Optimization

1. Every completed poll calculates a deterministic `fingerprint` (`latestTimestamp | count | speedSum`).
2. `useLivePolling` compares the new `fingerprint` against `lastFingerprintRef.current`:
   - **Fresh (`isFresh === true`):** Updates React state (`trains` or `vessels`), increments `freshCount`, and logs a `FRESH` event.
   - **Unchanged (`isFresh === false`):** Increments `pollCount` and `unchangedCount`, logs a `CACHED` event, and **skips overwriting** `trains`/`vessels` state so `TrafficMap` and Recharts charts avoid redundant re-renders.

## 4. Build & Code-Splitting Strategy

`vite.config.js` partitions heavy third-party dependencies via `rolldownOptions.output.manualChunks`:
- `vendor-react`: `react`, `react-dom`
- `vendor-leaflet`: `leaflet`, `react-leaflet`
- `vendor-recharts`: `recharts`, `d3-*`
- App entry (`index-*.js`): ~50 kB minified (~13.4 kB gzipped).
