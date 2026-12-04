function renderDeltaState(meta) {
  if (!meta || meta.lastStatus === 'idle') return 'Standby';
  if (meta.lastStatus === 'fresh') return 'New data';
  if (meta.lastStatus === 'unchanged') return 'Cached (no change)';
  if (meta.lastStatus === 'rate-limit') return `429 retry (${meta.backoffSeconds}s)`;
  if (meta.lastStatus === 'error') return `Retry (${meta.backoffSeconds}s)`;
  return 'Active';
}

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
          <span className="freshness-metric">
            State: <strong>{renderDeltaState(railMeta)}</strong>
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
          <span className="freshness-metric">
            State: <strong>{renderDeltaState(seaMeta)}</strong>
          </span>
        </div>
      </div>
    </section>
  );
}
