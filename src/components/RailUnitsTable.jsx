import { formatSpeedKmh, formatTimeShort } from '../utils/formatters.js';

export default function RailUnitsTable({ trains = [], loading = false, error = null }) {
  if (loading) {
    return (
      <div className="summary-skeleton-stack" aria-label="Loading tracked trains">
        <span className="skeleton skeleton--value" style={{ width: '100%', height: 18 }} />
        <span className="skeleton skeleton--value" style={{ width: '100%', height: 18 }} />
        <span className="skeleton skeleton--value" style={{ width: '100%', height: 18 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <h3>Unable to Load Train Feed</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (trains.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Active Trains Found</h3>
        <p>No live train positions are currently available from rata.digitraffic.fi.</p>
      </div>
    );
  }

  const topTrains = [...trains].sort((a, b) => b.speed - a.speed).slice(0, 12);

  return (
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
          {topTrains.map((t) => (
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
  );
}
