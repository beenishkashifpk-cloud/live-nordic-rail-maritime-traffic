import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import FreshnessBar from './components/FreshnessBar.jsx';
import KpiStrip from './components/KpiStrip.jsx';
import DashboardPanels from './components/DashboardPanels.jsx';
import RailSummaryPanel from './components/RailSummaryPanel.jsx';
import RailUnitsTable from './components/RailUnitsTable.jsx';
import Footer from './components/Footer.jsx';
import {
  fetchRailwaySnapshot,
  fetchRunningTrainMetadata,
} from './services/railwayService.js';
import { computeRailwayStats } from './utils/analytics.js';
import { formatTimeShort } from './utils/formatters.js';

const INITIAL_META = {
  lastFetch: null,
  sourceTimestamp: null,
  pollCount: 0,
  freshCount: 0,
};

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
  const [trains, setTrains] = useState([]);
  const [railLoading, setRailLoading] = useState(true);
  const [railError, setRailError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [railMeta, setRailMeta] = useState(INITIAL_META);

  const railMetadataRef = useRef(null);
  const lastFingerprintRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('nordradar-theme', theme);
    } catch {
      // Ignore storage access restrictions
    }
  }, [theme]);

  const runRailwayFetch = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (!railMetadataRef.current) {
        try {
          railMetadataRef.current = await fetchRunningTrainMetadata(controller.signal);
        } catch (metaErr) {
          if (metaErr?.name === 'AbortError') return;
          // Non-fatal: continue with raw train numbers if GraphQL metadata fails
        }
      }

      const snapshot = await fetchRailwaySnapshot({
        signal: controller.signal,
        metadataMap: railMetadataRef.current,
      });

      if (controller.signal.aborted) return;

      const isFresh = snapshot.fingerprint !== lastFingerprintRef.current;
      lastFingerprintRef.current = snapshot.fingerprint;

      setTrains(snapshot.trains);
      setRailError(null);
      setRailMeta((prev) => ({
        lastFetch: formatTimeShort(snapshot.fetchedAt),
        sourceTimestamp: formatTimeShort(snapshot.latestTimestamp),
        pollCount: prev.pollCount + 1,
        freshCount: prev.freshCount + (isFresh ? 1 : 0),
      }));
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setRailError(err?.message || 'Failed to fetch railway feed.');
    } finally {
      if (!controller.signal.aborted) {
        setRailLoading(false);
        setIsRefreshing(false);
      }
    }
  }, []);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    void runRailwayFetch();
  };

  useEffect(() => {
    void runRailwayFetch();
    return () => {
      abortRef.current?.abort();
    };
  }, [runRailwayFetch]);

  const railStats = useMemo(() => computeRailwayStats(trains), [trains]);

  const connectionState = railError
    ? 'error'
    : trains.length > 0
      ? 'live'
      : 'standby';

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="dashboard-app">
      <Header
        connectionState={connectionState}
        isPolling={false}
        onRefreshNow={handleManualRefresh}
        isRefreshing={isRefreshing}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="dashboard-container">
        {railError && (
          <div className="alert-banner" role="alert">
            <span>Railway API alert: {railError}</span>
            <button type="button" className="ctrl-btn" onClick={handleManualRefresh}>
              Retry
            </button>
          </div>
        )}

        <FreshnessBar railMeta={railMeta} seaMeta={INITIAL_META} />

        <KpiStrip
          loading={railLoading}
          stats={{
            activeTrains: railError ? '—' : String(railStats.totalCount),
            activeTrainsSub: `${railStats.movingCount} moving · ${railStats.stoppedCount} stopped`,
            visibleVessels: '—',
            avgTrainSpeed: railError ? '—' : `${railStats.avgMovingSpeed} km/h`,
            avgTrainSpeedSub: `Across ${railStats.movingCount} moving trains`,
            peakTrainSpeed: railError ? '—' : `${railStats.peakSpeed} km/h`,
            peakTrainSpeedSub: railStats.fastestTrain
              ? `Train #${railStats.fastestTrain.trainNumber} (${railStats.fastestTrain.trainType || railStats.fastestTrain.trainCategory})`
              : 'No moving train reported',
            underwayVessels: '—',
          }}
        />

        <DashboardPanels
          railAnalyticsSlot={
            <RailSummaryPanel stats={railStats} loading={railLoading} error={railError} />
          }
          tableSlot={<RailUnitsTable trains={trains} loading={railLoading} error={railError} />}
        />
      </main>

      <Footer />
    </div>
  );
}
