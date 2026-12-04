const STATUS_BADGE = {
  fresh: { label: 'FRESH', className: 'feed-badge--fresh' },
  unchanged: { label: 'CACHED', className: 'feed-badge--cached' },
  'rate-limit': { label: '429 BACKOFF', className: 'feed-badge--warn' },
  error: { label: 'ERROR', className: 'feed-badge--error' },
};

export default function ActivityFeed({ events = [] }) {
  if (events.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Activity Events Yet</h3>
        <p>
          Fresh API responses, unchanged cache hits, and rate-limit events will appear here in real
          time.
        </p>
      </div>
    );
  }

  return (
    <ul className="activity-feed-list" aria-label="Live API Poll Log">
      {events.map((ev) => {
        const badge = STATUS_BADGE[ev.status] || STATUS_BADGE.unchanged;
        return (
          <li key={ev.id} className="activity-feed-item">
            <div className="activity-feed-top">
              <div className="activity-feed-badges">
                <span
                  className={`freshness-badge ${
                    ev.source === 'RAIL' ? 'freshness-badge--rail' : 'freshness-badge--sea'
                  }`}
                >
                  {ev.source}
                </span>
                <span className={`feed-badge ${badge.className}`}>{badge.label}</span>
              </div>
              <span className="mono activity-time">{ev.fetchedAt}</span>
            </div>
            <p className="activity-detail">{ev.detail}</p>
          </li>
        );
      })}
    </ul>
  );
}
