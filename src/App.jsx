import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import FreshnessBar from './components/FreshnessBar.jsx';
import KpiStrip from './components/KpiStrip.jsx';
import DashboardPanels from './components/DashboardPanels.jsx';
import TrafficMap from './components/TrafficMap.jsx';
import RailSummaryPanel from './components/RailSummaryPanel.jsx';
import SeaSummaryPanel from './components/SeaSummaryPanel.jsx';
import InsightsSection from './components/InsightsSection.jsx';
import ActivityFeed from './components/ActivityFeed.jsx';
import TrafficExplorerTable from './components/TrafficExplorerTable.jsx';
import ToastStack from './components/ToastStack.jsx';
import Footer from './components/Footer.jsx';
import { useNordRadarData } from './hooks/useNordRadarData.js';
import {
  buildTrafficInsights,
  computeMaritimeStats,
  computeRailwayStats,
  computeRegionalActivity,
} from './utils/analytics.js';

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem('nordradar-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef(new Map());

  const {
    isPolling,
    isTabHidden,
    togglePolling,
    refreshNow,
    trains,
    vessels,
    activityEvents,
    railMeta,
    railLoading,
    railError,
    seaMeta,
    seaLoading,
    seaError,
    isRefreshing,
  } = useNordRadarData();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('nordradar-theme', theme);
    } catch {
      // Ignore storage access restrictions
    }
  }, [theme]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const id of timers.values()) {
        clearTimeout(id);
      }
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (message, tone = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, message, tone }, ...prev].slice(0, 3));
      const timer = setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  const railStats = useMemo(() => computeRailwayStats(trains), [trains]);
  const seaStats = useMemo(() => computeMaritimeStats(vessels), [vessels]);
  const regionalActivity = useMemo(
    () => computeRegionalActivity(trains, vessels),
    [trains, vessels]
  );
  const trafficInsights = useMemo(
    () => buildTrafficInsights(railStats, seaStats, regionalActivity),
    [railStats, seaStats, regionalActivity]
  );

  const hasAnyError = Boolean(railError || seaError);
  const isRateLimited =
    railMeta.lastStatus === 'rate-limit' || seaMeta.lastStatus === 'rate-limit';

  const connectionState = !isPolling
    ? 'paused'
    : railError && seaError
      ? 'error'
      : hasAnyError || isRateLimited || isTabHidden
        ? 'degraded'
        : trains.length > 0 || vessels.length > 0
          ? 'live'
          : 'standby';

  const handleToggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      return next;
    });
  };

  const handleTogglePolling = () => {
    const nextPaused = isPolling;
    togglePolling();
    pushToast(
      nextPaused ? 'Automatic polling paused.' : 'Automatic live polling resumed.',
      nextPaused ? 'warn' : 'info'
    );
  };

  const handleManualRefresh = () => {
    void refreshNow().then(() => {
      pushToast('Synchronized railway & maritime feeds.', 'info');
    });
  };

  return (
    <div className="dashboard-app">
      <a href="#main-content" className="skip-link">
        Skip to dashboard content
      </a>

      <Header
        connectionState={connectionState}
        isPolling={isPolling}
        onTogglePolling={handleTogglePolling}
        onRefreshNow={handleManualRefresh}
        isRefreshing={isRefreshing}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main id="main-content" className="dashboard-container">
        {hasAnyError && (
          <div className="alert-banner" role="alert">
            <span>
              {railError && `Railway API alert: ${railError} `}
              {seaError && `Maritime AIS alert: ${seaError}`}
            </span>
            <button type="button" className="ctrl-btn" onClick={handleManualRefresh}>
              Retry
            </button>
          </div>
        )}

        <FreshnessBar railMeta={railMeta} seaMeta={seaMeta} />

        <KpiStrip
          loading={railLoading && seaLoading}
          stats={{
            activeTrains: railError ? '—' : String(railStats.totalCount),
            activeTrainsSub: `${railStats.movingCount} moving · ${railStats.stoppedCount} stopped`,
            visibleVessels: seaError ? '—' : String(seaStats.totalCount),
            visibleVesselsSub: `${seaStats.typeBreakdown[0]?.name || 'AIS'} top category`,
            avgTrainSpeed: railError ? '—' : `${railStats.avgMovingSpeed} km/h`,
            avgTrainSpeedSub: `Across ${railStats.movingCount} moving trains`,
            peakTrainSpeed: railError ? '—' : `${railStats.peakSpeed} km/h`,
            peakTrainSpeedSub: railStats.fastestTrain
              ? `Train #${railStats.fastestTrain.trainNumber} (${railStats.fastestTrain.trainType || railStats.fastestTrain.trainCategory})`
              : 'No moving train reported',
            underwayVessels: seaError ? '—' : String(seaStats.underwayCount),
            underwayVesselsSub: `${seaStats.mooredOrAnchoredCount} moored/anchored · avg ${seaStats.avgUnderwaySog} kt`,
          }}
        />

        <DashboardPanels
          mapSlot={
            <TrafficMap
              trains={trains}
              vessels={vessels}
              theme={theme}
              loading={railLoading && seaLoading}
            />
          }
          railAnalyticsSlot={
            <RailSummaryPanel stats={railStats} loading={railLoading} error={railError} />
          }
          seaAnalyticsSlot={
            <SeaSummaryPanel stats={seaStats} loading={seaLoading} error={seaError} />
          }
          insightsSlot={
            <InsightsSection
              regionalActivity={regionalActivity}
              insights={trafficInsights}
              loading={railLoading && seaLoading}
            />
          }
          feedSlot={<ActivityFeed events={activityEvents} />}
          tableSlot={
            <TrafficExplorerTable
              trains={trains}
              vessels={vessels}
              railLoading={railLoading}
              seaLoading={seaLoading}
              railError={railError}
              seaError={seaError}
            />
          }
        />
      </main>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      <Footer />
    </div>
  );
}
