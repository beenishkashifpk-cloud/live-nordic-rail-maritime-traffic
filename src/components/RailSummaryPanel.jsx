export default function RailSummaryPanel({ stats, loading = false, error = null }) {
  if (loading) {
    return (
      <div className="summary-skeleton-stack" aria-label="Loading railway analytics">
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
        <h3>Railway Analytics Unavailable</h3>
        <p>{error}</p>
      </div>
    );
  }

  if (!stats || stats.totalCount === 0) {
    return (
      <div className="empty-state">
        <h3>No Active Trains Reported</h3>
        <p>The Digitraffic railway feed returned zero active GPS train positions.</p>
      </div>
    );
  }

  const maxCat = Math.max(1, ...stats.categoryBreakdown.map((c) => c.count));

  return (
    <div className="rail-summary">
      <div className="summary-metrics-row">
        <div className="mini-stat">
          <span className="mini-stat-label">Moving</span>
          <strong className="mono">{stats.movingCount}</strong>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-label">Stationary</span>
          <strong className="mono">{stats.stoppedCount}</strong>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-label">Fastest Unit</span>
          <strong className="mono">
            {stats.fastestTrain
              ? `#${stats.fastestTrain.trainNumber} (${stats.peakSpeed} km/h)`
              : '—'}
          </strong>
        </div>
      </div>

      <div className="breakdown-list" aria-label="Train category breakdown">
        {stats.categoryBreakdown.slice(0, 5).map((cat) => (
          <div key={cat.name} className="breakdown-row">
            <div className="breakdown-label-row">
              <span>{cat.name}</span>
              <span className="mono">{cat.count}</span>
            </div>
            <div className="breakdown-track">
              <div
                className="breakdown-fill breakdown-fill--rail"
                style={{ width: `${Math.round((cat.count / maxCat) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
