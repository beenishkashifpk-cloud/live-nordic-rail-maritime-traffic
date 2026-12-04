export default function SeaSummaryPanel({ stats, loading = false, error = null }) {
  if (loading) {
    return (
      <div className="summary-skeleton-stack" aria-label="Loading maritime analytics">
        <span className="skeleton skeleton--text" style={{ width: '65%' }} />
        <span className="skeleton skeleton--value" style={{ width: '100%', height: 14 }} />
        <span className="skeleton skeleton--value" style={{ width: '85%', height: 14 }} />
        <span className="skeleton skeleton--value" style={{ width: '70%', height: 14 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <h3>Maritime Analytics Unavailable</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!stats || stats.totalCount === 0) {
    return (
      <div className="empty-state">
        <h3>No Vessels Reported</h3>
        <p>The Digitraffic AIS feed returned zero vessels in the active window.</p>
      </div>
    );
  }

  const maxType = Math.max(1, ...stats.typeBreakdown.map((t) => t.count));

  return (
    <div className="rail-summary">
      <div className="summary-metrics-row">
        <div className="mini-stat">
          <span className="mini-stat-label">Underway</span>
          <strong className="mono">{stats.underwayCount}</strong>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-label">Avg Moving SOG</span>
          <strong className="mono">{stats.avgUnderwaySog} kt</strong>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-label">Peak SOG</span>
          <strong className="mono">
            {stats.fastestVessel ? `${stats.peakSog} kt` : '—'}
          </strong>
        </div>
      </div>

      <div className="breakdown-list" aria-label="Vessel type breakdown">
        {stats.typeBreakdown.slice(0, 5).map((item) => (
          <div key={item.name} className="breakdown-row">
            <div className="breakdown-label-row">
              <span>{item.name}</span>
              <span className="mono">{item.count}</span>
            </div>
            <div className="breakdown-track">
              <div
                className="breakdown-fill breakdown-fill--sea"
                style={{ width: `${Math.round((item.count / maxType) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
