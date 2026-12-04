import { memo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function RailSummaryPanel({ stats, loading = false, error = null }) {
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

      <div className="chart-box">
        <div className="chart-title">Train Speed Distribution (km/h)</div>
        <div className="chart-canvas">
          <ResponsiveContainer width="100%" height={145}>
            <BarChart data={stats.speedDistribution} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
              <XAxis dataKey="band" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'rgba(56,189,248,0.08)' }}
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: 'var(--text-primary)',
                }}
              />
              <Bar dataKey="count" name="Trains" fill="var(--accent-rail)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="breakdown-list" aria-label="Train category breakdown">
        {stats.categoryBreakdown.slice(0, 4).map((cat) => (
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

export default memo(RailSummaryPanel);
