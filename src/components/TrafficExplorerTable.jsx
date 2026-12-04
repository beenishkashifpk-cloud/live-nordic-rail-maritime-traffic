import { memo, useMemo, useState } from 'react';
import { formatSpeedKmh, formatSpeedKnots, formatTimeShort } from '../utils/formatters.js';

function TrafficExplorerTable({
  trains = [],
  vessels = [],
  railLoading = false,
  seaLoading = false,
  railError = null,
  seaError = null,
}) {
  const [activeTab, setActiveTab] = useState('trains');
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredTrains = useMemo(() => {
    const list = normalizedQuery
      ? trains.filter(
          (t) =>
            String(t.trainNumber).includes(normalizedQuery) ||
            (t.trainCategory || '').toLowerCase().includes(normalizedQuery) ||
            (t.trainType || '').toLowerCase().includes(normalizedQuery) ||
            (t.commuterLineId || '').toLowerCase().includes(normalizedQuery)
        )
      : trains;
    return [...list].sort((a, b) => b.speed - a.speed).slice(0, 20);
  }, [trains, normalizedQuery]);

  const filteredVessels = useMemo(() => {
    const list = normalizedQuery
      ? vessels.filter(
          (v) =>
            (v.name || '').toLowerCase().includes(normalizedQuery) ||
            String(v.mmsi).includes(normalizedQuery) ||
            (v.shipCategory || '').toLowerCase().includes(normalizedQuery) ||
            (v.destination || '').toLowerCase().includes(normalizedQuery)
        )
      : vessels;
    return [...list].sort((a, b) => b.sog - a.sog).slice(0, 20);
  }, [vessels, normalizedQuery]);

  const isLoading = activeTab === 'trains' ? railLoading : seaLoading;
  const activeError = activeTab === 'trains' ? railError : seaError;

  return (
    <div className="explorer-wrap">
      <div className="explorer-toolbar">
        <div className="tab-group" role="tablist" aria-label="Traffic Unit Type">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'trains'}
            className={`tab-btn ${activeTab === 'trains' ? 'tab-btn--active-rail' : ''}`}
            onClick={() => setActiveTab('trains')}
          >
            Trains ({trains.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'vessels'}
            className={`tab-btn ${activeTab === 'vessels' ? 'tab-btn--active-sea' : ''}`}
            onClick={() => setActiveTab('vessels')}
          >
            Vessels ({vessels.length})
          </button>
        </div>

        <input
          type="search"
          className="search-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            activeTab === 'trains' ? 'Filter train #, type, category...' : 'Filter vessel, MMSI, dest...'
          }
          aria-label="Filter tracked units"
        />
      </div>

      {isLoading ? (
        <div className="summary-skeleton-stack" aria-label="Loading tracked units">
          <span className="skeleton skeleton--value" style={{ width: '100%', height: 18 }} />
          <span className="skeleton skeleton--value" style={{ width: '100%', height: 18 }} />
          <span className="skeleton skeleton--value" style={{ width: '100%', height: 18 }} />
        </div>
      ) : activeError ? (
        <div className="empty-state">
          <h3>Unable to Load {activeTab === 'trains' ? 'Train' : 'Vessel'} Feed</h3>
          <p>{activeError}</p>
        </div>
      ) : activeTab === 'trains' ? (
        filteredTrains.length === 0 ? (
          <div className="empty-state">
            <h3>No Active Trains Found</h3>
            <p>No trains match the current filter or API feed.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Train</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Speed</th>
                  <th>Coordinates</th>
                  <th>GPS Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredTrains.map((t) => (
                  <tr key={t.id}>
                    <td className="mono">
                      #{t.trainNumber}
                      {t.commuterLineId ? ` (${t.commuterLineId})` : ''}
                    </td>
                    <td>{t.trainCategory}</td>
                    <td className="mono">{t.trainType || '—'}</td>
                    <td className="mono">{formatSpeedKmh(t.speed)}</td>
                    <td className="mono">
                      {t.lat.toFixed(3)}, {t.lon.toFixed(3)}
                    </td>
                    <td className="mono">{formatTimeShort(t.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : filteredVessels.length === 0 ? (
        <div className="empty-state">
          <h3>No Vessels Found</h3>
          <p>No vessels match the current filter or AIS feed.</p>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vessel</th>
                <th>Type</th>
                <th>Status</th>
                <th>SOG</th>
                <th>Course</th>
                <th>Destination</th>
              </tr>
            </thead>
            <tbody>
              {filteredVessels.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div>{v.name}</div>
                    <div className="mono sub-cell">{v.mmsi}</div>
                  </td>
                  <td>{v.shipCategory}</td>
                  <td>{v.navStatusLabel}</td>
                  <td className="mono">{formatSpeedKnots(v.sog)}</td>
                  <td className="mono">
                    {v.displayCourse !== null ? `${Math.round(v.displayCourse)}°` : '—'}
                  </td>
                  <td className="mono">{v.destination}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default memo(TrafficExplorerTable);
