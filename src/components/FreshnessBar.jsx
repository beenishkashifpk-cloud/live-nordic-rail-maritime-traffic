export default function FreshnessBar({ railMeta, seaMeta }) {
  return (
    <section className="freshness-bar" aria-label="API Data Freshness Indicators">
      <div className="freshness-card" data-testid="rail-freshness">
        <div className="freshness-source">
          <span className="freshness-badge freshness-badge--rail">Rail GPS</span>
          <span className="freshness-cadence">Poll ~3s · Cache 5s</span>
        </div>
        <div className="freshness-metrics">
          <span className="freshness-metric">
            Fetched: <strong className="mono">{railMeta.lastFetch || '—'}</strong>
          </span>
          <span className="freshness-metric">
            Source TS: <strong className="mono">{railMeta.sourceTimestamp || '—'}</strong>
          </span>
          <span className="freshness-metric">
            Fresh / Polls:{' '}
            <strong className="mono">
              {railMeta.freshCount}/{railMeta.pollCount}
            </strong>
          </span>
        </div>
      </div>

      <div className="freshness-card" data-testid="sea-freshness">
        <div className="freshness-source">
          <span className="freshness-badge freshness-badge--sea">Maritime AIS</span>
          <span className="freshness-cadence">Poll ~60s · Cache 60s</span>
        </div>
        <div className="freshness-metrics">
          <span className="freshness-metric">
            Fetched: <strong className="mono">{seaMeta.lastFetch || '—'}</strong>
          </span>
          <span className="freshness-metric">
            Source TS: <strong className="mono">{seaMeta.sourceTimestamp || '—'}</strong>
          </span>
          <span className="freshness-metric">
            Fresh / Polls:{' '}
            <strong className="mono">
              {seaMeta.freshCount}/{seaMeta.pollCount}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
