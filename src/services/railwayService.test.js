import { ApiError, DIGITRAFFIC_USER_AGENT, fetchDigitrafficJson } from './digitrafficClient.js';
import {
  buildTrainMetadataMap,
  computeRailFingerprint,
  enrichTrains,
  fetchRailwaySnapshot,
  normalizeTrainLocations,
} from './railwayService.js';
import { computeRailwayStats } from '../utils/analytics.js';

describe('digitrafficClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends Digitraffic-User header and returns parsed JSON on 200', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([{ trainNumber: 12 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const data = await fetchDigitrafficJson('https://rata.digitraffic.fi/api/v1/test');
    expect(data).toEqual([{ trainNumber: 12 }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['Digitraffic-User']).toBe(DIGITRAFFIC_USER_AGENT);
  });

  it('parses Retry-After and throws typed ApiError on HTTP 429', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Too many requests', {
        status: 429,
        headers: { 'Retry-After': '15' },
      })
    );

    await expect(fetchDigitrafficJson('https://rata.digitraffic.fi/api/v1/test')).rejects.toMatchObject({
      name: 'ApiError',
      status: 429,
      retryAfterMs: 15000,
      code: 'RATE_LIMITED',
    });
  });

  it('throws ApiError with NETWORK_ERROR when fetch rejects', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    let caught;
    try {
      await fetchDigitrafficJson('https://rata.digitraffic.fi/api/v1/test');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(ApiError);
    expect(caught.code).toBe('NETWORK_ERROR');
  });
});

describe('railwayService and analytics', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes valid train locations and filters invalid coordinates', () => {
    const raw = [
      {
        trainNumber: 28,
        departureDate: '2026-12-04',
        speed: 159,
        timestamp: '2026-12-04T03:00:00.000Z',
        isGpsLocation: true,
        accuracy: 0,
        location: { type: 'Point', coordinates: [22.936, 62.676] },
      },
      {
        trainNumber: 99,
        departureDate: '2026-12-04',
        speed: 40,
        location: { type: 'Point', coordinates: [25.0, 999] }, // invalid lat
      },
      {
        trainNumber: 100,
        location: null,
      },
    ];

    const normalized = normalizeTrainLocations(raw);
    expect(normalized).toHaveLength(1);
    expect(normalized[0]).toMatchObject({
      trainNumber: 28,
      lat: 62.676,
      lon: 22.936,
      speed: 159,
      isGpsLocation: true,
    });
  });

  it('enriches normalized trains with GraphQL metadata and computes statistics', () => {
    const locations = normalizeTrainLocations([
      {
        trainNumber: 28,
        departureDate: '2026-12-04',
        speed: 160,
        timestamp: '2026-12-04T03:00:05.000Z',
        location: { type: 'Point', coordinates: [22.9, 62.6] },
      },
      {
        trainNumber: 8207,
        departureDate: '2026-12-04',
        speed: 60,
        timestamp: '2026-12-04T03:00:00.000Z',
        location: { type: 'Point', coordinates: [24.8, 60.2] },
      },
      {
        trainNumber: 9,
        departureDate: '2026-12-04',
        speed: 0,
        timestamp: '2026-12-04T02:59:50.000Z',
        location: { type: 'Point', coordinates: [29.7, 62.6] },
      },
    ]);

    const metaMap = buildTrainMetadataMap({
      data: {
        currentlyRunningTrains: [
          {
            trainNumber: 28,
            departureDate: '2026-12-04',
            commuterLineid: '',
            trainType: { name: 'S', trainCategory: { name: 'Long-distance' } },
            operator: { shortCode: 'vr' },
          },
          {
            trainNumber: 8207,
            departureDate: '2026-12-04',
            commuterLineid: 'A',
            trainType: { name: 'HL', trainCategory: { name: 'Commuter' } },
            operator: { shortCode: 'vr' },
          },
        ],
      },
    });

    const enriched = enrichTrains(locations, metaMap);
    expect(enriched[0].trainType).toBe('S');
    expect(enriched[0].trainCategory).toBe('Long-distance');
    expect(enriched[1].commuterLineId).toBe('A');
    expect(enriched[2].trainCategory).toBe('Unclassified');

    const stats = computeRailwayStats(enriched);
    expect(stats.totalCount).toBe(3);
    expect(stats.movingCount).toBe(2);
    expect(stats.stoppedCount).toBe(1);
    expect(stats.avgMovingSpeed).toBe(110);
    expect(stats.peakSpeed).toBe(160);
    expect(stats.fastestTrain.trainNumber).toBe(28);

    const fp = computeRailFingerprint(enriched);
    expect(fp.latestTimestamp).toBe('2026-12-04T03:00:05.000Z');
  });

  it('fetchRailwaySnapshot returns enriched trains and fingerprint', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            trainNumber: 34,
            departureDate: '2026-12-04',
            speed: 140,
            timestamp: '2026-12-04T03:01:00.000Z',
            isGpsLocation: true,
            location: { type: 'Point', coordinates: [24.82, 60.68] },
          },
        ]),
        { status: 200 }
      )
    );

    const snapshot = await fetchRailwaySnapshot();
    expect(snapshot.trains).toHaveLength(1);
    expect(snapshot.latestTimestamp).toBe('2026-12-04T03:01:00.000Z');
    expect(snapshot.fingerprint).toContain('2026-12-04T03:01:00.000Z|1|140');
  });

  it('handles empty railway payload and HTTP 500 cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200 })
    );
    const emptySnapshot = await fetchRailwaySnapshot();
    expect(emptySnapshot.trains).toEqual([]);
    expect(emptySnapshot.fingerprint).toBe('empty:0');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('Internal error', { status: 500 })
    );
    await expect(fetchRailwaySnapshot()).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      code: 'HTTP_ERROR',
    });
  });
});
