import { Moon, Pause, Play, Radar, RefreshCw, Sun } from 'lucide-react';

const STATUS_LABELS = {
  live: 'Live Polling',
  standby: 'Standby',
  paused: 'Polling Paused',
  degraded: 'Rate Limited / Retrying',
  error: 'Feed Unavailable',
};

export default function Header({
  connectionState = 'standby',
  isPolling = false,
  onTogglePolling,
  onRefreshNow,
  isRefreshing = false,
  theme = 'dark',
  onToggleTheme,
}) {
  const pillModifier =
    connectionState === 'live'
      ? 'status-pill--live'
      : connectionState === 'error'
        ? 'status-pill--error'
        : connectionState === 'paused' || connectionState === 'degraded'
          ? 'status-pill--paused'
          : '';

  return (
    <header className="top-header">
      <div className="top-header-inner">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            <Radar size={20} />
          </div>
          <div>
            <div className="brand-title-row">
              <h1 className="brand-title">NORDRADAR</h1>
              <span className="brand-tag">FI · BALTIC</span>
            </div>
            <p className="brand-subtitle">
              Live Nordic Rail &amp; Maritime Traffic Intelligence Dashboard
            </p>
          </div>
        </div>

        <div className="header-controls">
          <div
            className={`status-pill ${pillModifier}`}
            role="status"
            aria-live="polite"
            data-testid="connection-status"
          >
            <span
              className={`status-dot ${connectionState === 'live' ? 'status-dot--pulse' : ''}`}
              aria-hidden="true"
            />
            <span>{STATUS_LABELS[connectionState] || STATUS_LABELS.standby}</span>
          </div>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onTogglePolling}
            disabled={!onTogglePolling}
            aria-label={isPolling ? 'Pause automatic polling' : 'Resume automatic polling'}
          >
            {isPolling ? <Pause size={14} /> : <Play size={14} />}
            <span>{isPolling ? 'Pause' : 'Resume'}</span>
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onRefreshNow}
            disabled={!onRefreshNow || isRefreshing}
            aria-label="Fetch latest API data now"
          >
            <RefreshCw size={14} />
            <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
          </button>

          <button
            type="button"
            className="ctrl-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
