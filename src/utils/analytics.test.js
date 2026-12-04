import {
  buildTrafficInsights,
  classifyNordicZone,
  computeMaritimeStats,
  computeRailwayStats,
  computeRegionalActivity,
} from './analytics.js';

describe('Traffic analytics & insights (Chunk 8)', () => {
  it('classifies Nordic coordinates into regional zones and aggregates counts', () => {
    expect(classifyNordicZone(60.17, 24.94)).toBe('Helsinki & Gulf of Finland');
    expect(classifyNordicZone(60.45, 22.26)).toBe('SW Archipelago & Turku');
    expect(classifyNordicZone(61.5, 23.77)).toBe('Central Lakeland (Tampere–Kuopio)');
    expect(classifyNordicZone(65.01, 25.47)).toBe('Bothnia & Oulu Corridor');
    expect(classifyNordicZone(66.5, 25.7)).toBe('Lapland & Far North');

    const trains = [
      { lat: 60.17, lon: 24.94, speed: 140, trainCategory: 'Long-distance' },
      { lat: 60.2, lon: 24.9, speed: 70, trainCategory: 'Commuter' },
    ];
    const vessels = [{ lat: 60.1, lon: 25.0, sog: 12.5, navStat: 0, shipCategory: 'Cargo' }];

    const regional = computeRegionalActivity(trains, vessels);
    expect(regional[0]).toEqual({
      zone: 'Helsinki & Gulf of Finland',
      trains: 2,
      vessels: 1,
      total: 3,
    });

    const railStats = computeRailwayStats(trains);
    const seaStats = computeMaritimeStats(vessels);
    const insights = buildTrafficInsights(railStats, seaStats, regional);

    expect(insights.length).toBeGreaterThanOrEqual(4);
    expect(insights[0]).toContain('100% of tracked trains (2/2)');
    expect(insights.some((line) => line.includes('Helsinki & Gulf of Finland'))).toBe(true);
  });
});
