# NordRadar — University Presentation & Viva Guide

*Prepared for live dashboard project demonstration (Deadline: 13 December 2026).*

---

## 1. Core Concepts Explained (English + Roman Urdu)

### What NordRadar Does
- **English:** NordRadar is a single-page real-time transportation intelligence dashboard that monitors live trains across Finland and AIS vessels across the Baltic Sea using free public Digitraffic APIs. It combines interactive Leaflet mapping, Recharts speed and regional analytics, live polling delta detection, and searchable unit tables.
- **Roman Urdu:** NordRadar aik single-page live transportation dashboard hai jo Finland ki live trains aur Baltic Sea ke ships (vessels) ko real-time mein track karta hai. Yeh free Digitraffic APIs se live data fetch karke interactive map, charts aur statistics dikhata hai.

### Why Digitraffic Was Selected
- **English:** Digitraffic is genuinely free, requires no API key or paid trial, allows direct browser requests via CORS (`Access-Control-Allow-Origin: *`), updates train GPS data every 4–10 seconds (fitting 3-second polling), and is not a weather API. Competitors like OpenSky failed on anonymous quota (~100 calls/day) and CORS, while CoinGecko limits free Demo keys to 10,000 calls/month.
- **Roman Urdu:** Digitraffic bilkul free hai, is mein koi API key ya payment nahi chahiye, browser se direct CORS allow karta hai, aur trains ka data har 4–10 seconds mein update hota hai — is liye 3-second polling ke liye best hai (jabke weather APIs mana theen aur OpenSky/CoinGecko par strict limits theen).

### How REST APIs Work
- **English:** A REST API exposes resources over HTTP URLs (endpoints) returning structured JSON. NordRadar sends `GET` requests to `train-locations/latest/` and `ais/v1/locations`, and a `POST` GraphQL query for running train categories, identifying itself via the non-PII `Digitraffic-User` header.
- **Roman Urdu:** REST API HTTP URLs ke zariye JSON data provide karti hai. Hamara app `GET` aur `POST` requests bhejta hai aur server JSON format mein live train aur ship positions wapas bhejta hai.

### How `fetch()` Retrieves Data
- **English:** `fetch(url, options)` initiates an asynchronous HTTP network request from the browser and returns a `Promise` that resolves to a `Response` object, which we parse with `await response.json()`.
- **Roman Urdu:** `fetch()` browser ka built-in function hai jo bina page reload kiye external API se data mangwata hai aur aik `Promise` return karta hai.

### What Promises Are & Why `async/await` Is Useful
- **English:** A `Promise` represents an eventual completion or failure of an asynchronous operation (`pending`, `fulfilled`, `rejected`). `async/await` lets us write asynchronous code sequentially with clean `try / catch / finally` error handling instead of nested `.then()` callbacks.
- **Roman Urdu:** `Promise` kisi async kaam (jaise API call) ke future result ko represent karta hai. `async/await` code ko readable aur clean banata hai taa-ke hum `try/catch` se errors easily handle kar sakein.

### How `setInterval()`, `setTimeout()`, and `clearInterval()` Work in Polling
- **English:**
  - `setInterval(fn, 3000)` triggers rail checks every 3 seconds; a separate `setInterval(fn, 60000)` checks maritime AIS every 60 seconds.
  - `setTimeout` handles two tasks: (1) aborting slow requests after 12 seconds via `AbortController`, and (2) waiting for the `Retry-After` / exponential backoff period after HTTP `429` or network errors.
  - `clearInterval` and `clearTimeout` run in React `useEffect` cleanup (and when pausing or hiding the browser tab) to prevent memory leaks and zombie requests.
- **Roman Urdu:** `setInterval` har 3 seconds baad train data aur har 60 seconds baad ship data check karta hai. `setTimeout` request timeout aur 429 rate-limit backoff delay ke liye use hota hai. Jab user pause kare ya page close/tab hide ho to `clearInterval` timers ko saaf kar deta hai taa-ke memory leak na ho.

### How New Data Is Detected (Fresh vs. Cached)
- **English:** Frequent polling is NOT the same as new underlying data. Rail endpoints have `Cache-Control: max-age=5`, so polling every 3 seconds often returns identical data. NordRadar calculates a deterministic `fingerprint` (`latestTimestamp | count | speedSum`). Only when the fingerprint changes does `Fresh / Polls` increment `Fresh` and update the map/charts.
- **Roman Urdu:** Har 3 second request bhejne ka matlab yeh nahi ke har dafa naya data aaye. Hum API ke source timestamp aur payload ka fingerprint compare karte hain: agar data naya ho to `FRESH` count barhta hai, warna `CACHED (no change)` show hota hai.

### How Rate Limits Are Handled
- **English:**
  1. Combined steady-state request rate is kept around ~22 req/min (well under Digitraffic's 60 req/min IP baseline).
  2. In-flight guard (`inFlightRef`) prevents overlapping requests if a call is slow.
  3. `document.visibilitychange` pauses polling when the tab is hidden.
  4. HTTP `429` parses the `Retry-After` header and pauses polling using exponential backoff (`setTimeout`).

### How Geographic Coordinates, Charts, and Statistics Are Calculated
- **English:** Digitraffic returns GeoJSON coordinates in `[longitude, latitude]` order. NordRadar validates `[-90..90, -180..180]`, swaps to Leaflet's `[lat, lon]` order, computes moving vs. stopped counts, average moving speed, peak speed, speed histogram buckets (`km/h` and `knots`), and regional corridor totals in `src/utils/analytics.js`.

### Technical Limitations
1. Coverage is regional (Finland railway network & Baltic Sea AIS waters).
2. Maritime AIS updates roughly every 60 seconds, unlike railway GPS (4–10 seconds).
3. AIS `heading: 511` means heading unavailable; NordRadar falls back to Course Over Ground (`cog`).
4. Rate limits are per IP, so shared campus Wi-Fi requires conservative polling and `429` backoff.

---

## 2. Likely Instructor Viva Questions & Answers

**Q1: Why didn't you poll the Maritime API every 2–3 seconds like the Railway API?**  
- **EN:** Because Digitraffic's maritime AIS endpoint caches responses for 60 seconds (`Cache-Control: max-age=60`) and refreshes `dataUpdatedTime` roughly once per minute. Polling it every 2 seconds would waste 29 redundant requests per minute and risk HTTP `429`. Matching each poll interval to the source's true cadence is better engineering.
- **RU:** Maritime API har 60 seconds mein update hoti hai (`max-age=60`). Agar usay har 3 seconds par call karein to sirf duplicate calls hongi aur rate limit (429) aa sakta hai. Is liye hum rail ko 3s par aur maritime ko 60s par poll karte hain.

**Q2: What happens if an API takes 5 seconds to respond while your interval is 3 seconds?**  
- **EN:** Our `useLivePolling` hook checks `inFlightRef.current`. If the previous request hasn't settled, the new interval tick skips cleanly so requests never stack up.

**Q3: How do you ensure no page reload occurs and no memory leaks happen?**  
- **EN:** Updates mutate React state asynchronously inside `useLivePolling`, updating only the affected components without reloading the page. When the component unmounts or polling pauses, `AbortController.abort()`, `clearInterval()`, and `clearTimeout()` clean up all network requests and timers.

**Q4: Why is there no API key or backend server in this repository?**  
- **EN:** Digitraffic is an open CC BY 4.0 government-backed data platform with permissive CORS (`*`), requiring no API key and only a non-PII `Digitraffic-User` header. Keeping it client-side eliminates secret leakage risks and deploys cleanly as a static Vite SPA on Vercel.

**Q5: How do you handle invalid or missing data in the live API?**  
- **EN:** `normalizeTrainLocations` and `normalizeVesselLocations` validate coordinate bounds, treat AIS `heading === 511` as `null` (falling back to `cog`), provide `'Unclassified'` / `'—'` defaults for missing metadata, and render explicit empty or error banners without crashing.
