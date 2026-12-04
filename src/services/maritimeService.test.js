import {
  buildVesselMetadataMap,
  computeSeaFingerprint,
  enrichVessels,
  fetchMaritimeSnapshot,
  normalizeVesselLocations,
} from './maritimeService.js';
import { computeMaritimeStats } from '../utils/analytics.js';
import { decodeNavStatus, decodeShipCategory } from '../utils/shipTypes.js';

describe('shipTypes decoders', () => {
  it('decodes AIS shipType ranges and navStat codes accurately', () => {
    expect(decodeShipCategory(70)).toBe('Cargo');
    expect(decodeShipCategory(82)).toBe('Tanker');
    expect(decodeShipCategory(60)).toBe('Passenger');
    expect(decodeShipCategory(30)).toBe('Fishing / Towing');
    expect(decodeShipCategory(0)).toBe('Unclassified');

    expect(decodeNavStatus(0)).toBe('Underway (Engine)');
    expect(decodeNavStatus(5)).toBe('Moored');
    expect(decodeNavStatus(1)).toBe('At Anchor');
  });
});

describe('maritimeService and analytics', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes AIS GeoJSON, handles heading=511 fallback to cog, and filters invalid coordinates', () => {
    const rawGeoJson = {
      type: 'FeatureCollection',
      dataUpdatedTime: '2026-12-04T05:00:00Z',
      features: [
        {
          mmsi: 230639000,
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [21.947, 60.27] },
          properties: {
            mmsi: 230639000,
            sog: 16.3,
            cog: 249.8,
            heading: 511, // AIS unavailable sentinel
            navStat: 0,
            timestampExternal: 1796324259666,
          },
        },
        {
          mmsi: 999999999,
          geometry: { type: 'Point', coordinates: [25.0, 120.0] }, // invalid lat
          properties: { sog: 5.0 },
        },
      ],
    };

    const normalized = normalizeVesselLocations(rawGeoJson);
    expect(normalized.dataUpdatedTime).toBe('2026-12-04T05:00:00Z');
    expect(normalized.vessels).toHaveLength(1);
    expect(normalized.vessels[0]).toMatchObject({
      mmsi: 230639000,
      lat: 60.27,
      lon: 21.947,
      sog: 16.3,
      heading: null,
      cog: 249.8,
      displayCourse: 249.8,
      navStatusLabel: 'Underway (Engine)',
    });
  });

  it('enriches vessels with /ais/v1/vessels metadata and computes maritime stats', () => {
    const { dataUpdatedTime, vessels } = normalizeVesselLocations({
      dataUpdatedTime: '2026-12-04T05:01:00Z',
      features: [
        {
          mmsi: 304217000,
          geometry: { type: 'Point', coordinates: [25.5, 60.1] },
          properties: { sog: 12.4, cog: 180, heading: 182, navStat: 0 },
        },
        {
          mmsi: 212006000,
          geometry: { type: 'Point', coordinates: [25.18, 60.21] },
          properties: { sog: 0.0, cog: 213.3, heading: 140, navStat: 5 },
        },
      ],
    });

    const metaMap = buildVesselMetadataMap([
      { mmsi: 304217000, name: 'KIARA', shipType: 70, destination: 'FI HEL', callSign: 'V2RF3' },
      { mmsi: 212006000, name: 'NORD STAR', shipType: 80, destination: '   ' },
    ]);

    const enriched = enrichVessels(vessels, metaMap);
    expect(enriched[0].name).toBe('KIARA');
    expect(enriched[0].shipCategory).toBe('Cargo');
    expect(enriched[0].destination).toBe('FI HEL');
    expect(enriched[1].destination).toBe('—');

    const stats = computeMaritimeStats(enriched);
    expect(stats.totalCount).toBe(2);
    expect(stats.underwayCount).toBe(1);
    expect(stats.mooredOrAnchoredCount).toBe(1);
    expect(stats.avgUnderwaySog).toBe(12.4);
    expect(stats.peakSog).toBe(12.4);
    expect(stats.fastestVessel.name).toBe('KIARA');

    const fp = computeSeaFingerprint(enriched, dataUpdatedTime);
    expect(fp.latestTimestamp).toBe('2026-12-04T05:01:00Z');
  });

  it('fetchMaritimeSnapshot handles AIS fetch and empty results cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          type: 'FeatureCollection',
          dataUpdatedTime: '2026-12-04T05:02:00Z',
          features: [],
        }),
        { status: 200 }
      )
    );

    const snapshot = await fetchMaritimeSnapshot();
    expect(snapshot.vessels).toEqual([]);
    expect(snapshot.latestTimestamp).toBe('2026-12-04T05:02:00Z');
  });
});
