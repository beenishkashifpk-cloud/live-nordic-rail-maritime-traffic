import { fetchDigitrafficJson } from './digitrafficClient.js';
import { isValidCoordinate } from '../utils/formatters.js';

export const RAIL_LOCATIONS_URL = 'https://rata.digitraffic.fi/api/v1/train-locations/latest/';
export const RAIL_GRAPHQL_URL = 'https://rata.digitraffic.fi/api/v2/graphql/graphql';

const RUNNING_TRAINS_QUERY =
  '{ currentlyRunningTrains { trainNumber departureDate commuterLineid trainType { name trainCategory { name } } operator { shortCode } } }';

export function normalizeTrainLocations(rawList) {
  if (!Array.isArray(rawList)) return [];

  const normalized = [];
  for (const item of rawList) {
    const coords = item?.location?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;

    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!isValidCoordinate(lat, lon)) continue;

    const trainNumber = Number(item.trainNumber);
    if (!Number.isFinite(trainNumber)) continue;

    const timestamp = typeof item.timestamp === 'string' ? item.timestamp : null;
    const timestampMs = timestamp ? Date.parse(timestamp) : NaN;

    normalized.push({
      id: `${trainNumber}-${item.departureDate || 'unknown'}`,
      trainNumber,
      departureDate: item.departureDate || '',
      speed: Number.isFinite(Number(item.speed)) ? Math.max(0, Number(item.speed)) : 0,
      lat,
      lon,
      accuracy: Number.isFinite(Number(item.accuracy)) ? Number(item.accuracy) : null,
      isGpsLocation: Boolean(item.isGpsLocation),
      timestamp,
      timestampMs: Number.isNaN(timestampMs) ? 0 : timestampMs,
      trainType: null,
      trainCategory: 'Unclassified',
      commuterLineId: '',
      operatorShortCode: '',
    });
  }

  return normalized;
}

export function buildTrainMetadataMap(graphqlPayload) {
  const map = new Map();
  const list = graphqlPayload?.data?.currentlyRunningTrains;
  if (!Array.isArray(list)) return map;

  for (const item of list) {
    const num = Number(item?.trainNumber);
    if (!Number.isFinite(num)) continue;

    const meta = {
      trainType: item?.trainType?.name || null,
      trainCategory: item?.trainType?.trainCategory?.name || 'Unclassified',
      commuterLineId: item?.commuterLineid || '',
      operatorShortCode: item?.operator?.shortCode || '',
    };

    if (item?.departureDate) {
      map.set(`${num}:${item.departureDate}`, meta);
    }
    if (!map.has(String(num))) {
      map.set(String(num), meta);
    }
  }

  return map;
}

export function enrichTrains(locations, metadataMap) {
  if (!metadataMap || metadataMap.size === 0) return locations;

  return locations.map((train) => {
    const exactKey = `${train.trainNumber}:${train.departureDate}`;
    const meta = metadataMap.get(exactKey) || metadataMap.get(String(train.trainNumber));
    if (!meta) return train;
    return {
      ...train,
      trainType: meta.trainType,
      trainCategory: meta.trainCategory,
      commuterLineId: meta.commuterLineId,
      operatorShortCode: meta.operatorShortCode,
    };
  });
}

export function computeRailFingerprint(trains) {
  if (!trains.length) return { latestTimestamp: null, fingerprint: 'empty:0' };

  let latestMs = 0;
  let latestTimestamp = null;
  let speedSum = 0;

  for (const t of trains) {
    speedSum += t.speed;
    if (t.timestampMs > latestMs) {
      latestMs = t.timestampMs;
      latestTimestamp = t.timestamp;
    }
  }

  return {
    latestTimestamp,
    fingerprint: `${latestTimestamp || 'none'}|${trains.length}|${Math.round(speedSum)}`,
  };
}

export async function fetchRunningTrainMetadata(signal) {
  const payload = await fetchDigitrafficJson(RAIL_GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: RUNNING_TRAINS_QUERY }),
    signal,
  });
  return buildTrainMetadataMap(payload);
}

export async function fetchRailwaySnapshot({ signal, metadataMap = null } = {}) {
  const rawLocations = await fetchDigitrafficJson(RAIL_LOCATIONS_URL, { signal });
  const normalized = normalizeTrainLocations(rawLocations);
  const enriched = enrichTrains(normalized, metadataMap);
  const { latestTimestamp, fingerprint } = computeRailFingerprint(enriched);

  return {
    trains: enriched,
    latestTimestamp,
    fingerprint,
    fetchedAt: new Date().toISOString(),
  };
}
