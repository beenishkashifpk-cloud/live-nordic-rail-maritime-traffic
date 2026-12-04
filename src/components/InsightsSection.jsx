import { memo } from 'react';
import { Globe2, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function InsightsSection({ regionalActivity = [], insights = [], loading = false }) {
  return (
    <section className="insights-grid" aria-label="Geographic Activity and Operational Insights">
      <article className="panel-card">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <Globe2 size={16} aria-hidden="true" />
            <h2 className="panel-title">Geographic Corridor Activity</h2>
          </div>
          <span className="panel-subtitle">Live rail &amp; maritime density by Nordic zone</span>
        </div>
        <div className="panel-body">
          {loading && regionalActivity.every((z) => z.total === 0) ? (
            <div className="summary-skeleton-stack">
              <span className="skeleton skeleton--value" style={{ width: '100%', height: 140 }} />
            </div>
          ) : (
            <div className="chart-canvas chart-canvas--tall">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={regionalActivity}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
                  <XAxis
                    dataKey="zone"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => v.split(' ')[0]}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="trains" name="Trains" fill="var(--accent-rail)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="vessels" name="Vessels" fill="var(--accent-sea)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </article>

      <article className="panel-card">
        <div className="panel-header">
          <div className="panel-title-wrap">
            <Sparkles size={16} aria-hidden="true" />
            <h2 className="panel-title">Live Telemetry Insights</h2>
          </div>
          <span className="panel-subtitle">Computed from real-time Digitraffic payloads</span>
        </div>
        <div className="panel-body">
          {insights.length === 0 ? (
            <div className="empty-state">
              <h3>Awaiting Telemetry</h3>
              <p>Calculated insights will appear once live rail or AIS records arrive.</p>
            </div>
          ) : (
            <ul className="insights-list">
              {insights.map((text, idx) => (
                <li key={idx} className="insight-item">
                  {text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </article>
    </section>
  );
}

export default memo(InsightsSection);
