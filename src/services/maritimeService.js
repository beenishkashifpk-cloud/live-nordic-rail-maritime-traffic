import { fetchDigitrafficJson } from './digitrafficClient.js';
import { isValidCoordinate } from '../utils/formatters.js';
import { decodeNavStatus, decodeShipCategory } from '../utils/shipTypes.js';

export const AIS_LOCATIONS_BASE_URL = 'https://meri.digitraffic.fi/api/ais/v1/locations';
export const AIS_VESSELS_URL = 'https://meri.digitraffic.fi/api/ais/v1/vessels';

export function buildVesselMetadataMap(rawVessels) {
  const map = new Map();
  if (!Array.isArray(rawVessels)) return map;

  for (const v of rawVessels) {
    const mmsi = Number(v?.mmsi);
    if (!Number.isFinite(mmsi)) continue;

    const shipType = Number.isFinite(Number(v?.shipType)) ? Number(v.shipType) : 0;
    const rawDest = typeof v?.destination === 'string' ? v.destination.trim() : '';

    map.set(mmsi, {
      name: typeof v?.name === 'string' && v.name.trim() ? v.name.trim() : `MMSI ${mmsi}`,
      shipType,
      shipCategory: decodeShipCategory(shipType),
      destination: rawDest || '—',
      callSign: typeof v?.callSign === 'string' ? v.callSign.trim() : '',
      imo: Number.isFinite(Number(v?.imo)) ? Number(v.imo) : null,
      draught: Number.isFinite(Number(v?.draught)) ? Number(v.draught) / 10 : null,
    });
  }

  return map;
}

export function normalizeVesselLocations(featureCollection) {
  const features = featureCollection?.features;
  if (!Array.isArray(features)) {
    return { dataUpdatedTime: featureCollection?.dataUpdatedTime || null, vessels: [] };
  }

  const vessels = [];
  for (const feature of features) {
    const coords = feature?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;

    const lon = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!isValidCoordinate(lat, lon)) continue;

    const props = feature?.properties || {};
    const mmsi = Number(feature?.mmsi ?? props?.mmsi);
    if (!Number.isFinite(mmsi)) continue;

    const rawSog = Number(props.sog);
    const sog = Number.isFinite(rawSog) && rawSog >= 0 ? rawSog : 0;

    const rawCog = Number(props.cog);
    const cog = Number.isFinite(rawCog) && rawCog >= 0 && rawCog <= 360 ? rawCog : null;

    const rawHeading = Number(props.heading);
    const heading =
      Number.isFinite(rawHeading) && rawHeading >= 0 && rawHeading < 360 ? rawHeading : null;

    const navStat = Number.isFinite(Number(props.navStat)) ? Number(props.navStat) : 15;
    const timestampExternal = Number.isFinite(Number(props.timestampExternal))
      ? Number(props.timestampExternal)
      : null;

    vessels.push({
      id: `ais-${mmsi}`,
      mmsi,
      name: `MMSI ${mmsi}`,
      shipType: 0,
      shipCategory: 'Unclassified',
      destination: '—',
      callSign: '',
      imo: null,
      lat,
      lon,
      sog,
      cog,
      heading,
      displayCourse: heading ?? cog ?? null,
      navStat,
      navStatusLabel: decodeNavStatus(navStat),
      timestampExternal,
    });
  }

  return {
    dataUpdatedTime:
      typeof featureCollection?.dataUpdatedTime === 'string'
        ? featureCollection.dataUpdatedTime
        : null,
    vessels,
  };
}

export function enrichVessels(vessels, vesselMetaMap) {
  if (!vesselMetaMap || vesselMetaMap.size === 0) return vessels;

  return vessels.map((vessel) => {
    const meta = vesselMetaMap.get(vessel.mmsi);
    if (!meta) return vessel;
    return {
      ...vessel,
      name: meta.name,
      shipType: meta.shipType,
      shipCategory: meta.shipCategory,
      destination: meta.destination,
      callSign: meta.callSign,
      imo: meta.imo,
    };
  });
}

export function computeSeaFingerprint(vessels, dataUpdatedTime) {
  if (!vessels.length && !dataUpdatedTime) {
    return { latestTimestamp: null, fingerprint: 'sea:empty:0' };
  }

  let sogSum = 0;
  for (const v of vessels) {
    sogSum += v.sog;
  }

  return {
    latestTimestamp: dataUpdatedTime || null,
    fingerprint: `${dataUpdatedTime || 'none'}|${vessels.length}|${Math.round(sogSum * 10)}`,
  };
}

export async function fetchVesselMetadata(signal) {
  const payload = await fetchDigitrafficJson(AIS_VESSELS_URL, { signal });
  return buildVesselMetadataMap(payload);
}

export async function fetchMaritimeSnapshot({
  signal,
  vesselMetaMap = null,
  windowMinutes = 60,
} = {}) {
  const fromMs = Date.now() - windowMinutes * 60 * 1000;
  const url = `${AIS_LOCATIONS_BASE_URL}?from=${fromMs}`;
  const featureCollection = await fetchDigitrafficJson(url, { signal });
  const { dataUpdatedTime, vessels } = normalizeVesselLocations(featureCollection);
  const enriched = enrichVessels(vessels, vesselMetaMap);
  const { latestTimestamp, fingerprint } = computeSeaFingerprint(enriched, dataUpdatedTime);

  return {
    vessels: enriched,
    latestTimestamp,
    fingerprint,
    fetchedAt: new Date().toISOString(),
  };
}
