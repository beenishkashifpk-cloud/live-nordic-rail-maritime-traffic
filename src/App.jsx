import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import FreshnessBar from './components/FreshnessBar.jsx';
import KpiStrip from './components/KpiStrip.jsx';
import DashboardPanels from './components/DashboardPanels.jsx';
import RailSummaryPanel from './components/RailSummaryPanel.jsx';
import SeaSummaryPanel from './components/SeaSummaryPanel.jsx';
import TrafficExplorerTable from './components/TrafficExplorerTable.jsx';
import Footer from './components/Footer.jsx';
import {
  fetchRailwaySnapshot,
  fetchRunningTrainMetadata,
} from './services/railwayService.js';
import { fetchMaritimeSnapshot, fetchVesselMetadata } from './services/maritimeService.js';
import { computeMaritimeStats, computeRailwayStats } from './utils/analytics.js';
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
  const [railMeta, setRailMeta] = useState(INITIAL_META);

  const [vessels, setVessels] = useState([]);
  const [seaLoading, setSeaLoading] = useState(true);
  const [seaError, setSeaError] = useState(null);
  const [seaMeta, setSeaMeta] = useState(INITIAL_META);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const railMetadataRef = useRef(null);
  const railFingerprintRef = useRef(null);
  const railAbortRef = useRef(null);

  const vesselMetadataRef = useRef(null);
  const seaFingerprintRef = useRef(null);
  const seaAbortRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('nordradar-theme', theme);
    } catch {
      // Ignore storage access restrictions
    }
  }, [theme]);

  const runRailwayFetch = useCallback(async () => {
    railAbortRef.current?.abort();
    const controller = new AbortController();
    railAbortRef.current = controller;

    try {
      if (!railMetadataRef.current) {
        try {
          railMetadataRef.current = await fetchRunningTrainMetadata(controller.signal);
        } catch (metaErr) {
          if (metaErr?.name === 'AbortError') return;
        }
      }

      const snapshot = await fetchRailwaySnapshot({
        signal: controller.signal,
        metadataMap: railMetadataRef.current,
      });

      if (controller.signal.aborted) return;

      const isFresh = snapshot.fingerprint !== railFingerprintRef.current;
      railFingerprintRef.current = snapshot.fingerprint;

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
      }
    }
  }, []);

  const runMaritimeFetch = useCallback(async () => {
    seaAbortRef.current?.abort();
    const controller = new AbortController();
    seaAbortRef.current = controller;

    try {
      if (!vesselMetadataRef.current) {
        try {
          vesselMetadataRef.current = await fetchVesselMetadata(controller.signal);
        } catch (metaErr) {
          if (metaErr?.name === 'AbortError') return;
        }
      }

      const snapshot = await fetchMaritimeSnapshot({
        signal: controller.signal,
        vesselMetaMap: vesselMetadataRef.current,
      });

      if (controller.signal.aborted) return;

      const isFresh = snapshot.fingerprint !== seaFingerprintRef.current;
      seaFingerprintRef.current = snapshot.fingerprint;

      setVessels(snapshot.vessels);
      setSeaError(null);
      setSeaMeta((prev) => ({
        lastFetch: formatTimeShort(snapshot.fetchedAt),
        sourceTimestamp: formatTimeShort(snapshot.latestTimestamp),
        pollCount: prev.pollCount + 1,
        freshCount: prev.freshCount + (isFresh ? 1 : 0),
      }));
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setSeaError(err?.message || 'Failed to fetch maritime AIS feed.');
    } finally {
      if (!controller.signal.aborted) {
        setSeaLoading(false);
      }
    }
  }, []);

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    void Promise.allSettled([runRailwayFetch(), runMaritimeFetch()]).finally(() => {
      setIsRefreshing(false);
    });
  };

  useEffect(() => {
    void runRailwayFetch();
    void runMaritimeFetch();
    return () => {
      railAbortRef.current?.abort();
      seaAbortRef.current?.abort();
    };
  }, [runRailwayFetch, runMaritimeFetch]);

  const railStats = useMemo(() => computeRailwayStats(trains), [trains]);
  const seaStats = useMemo(() => computeMaritimeStats(vessels), [vessels]);

  const hasAnyError = Boolean(railError || seaError);
  const connectionState =
    railError && seaError
      ? 'error'
      : hasAnyError
        ? 'degraded'
        : trains.length > 0 || vessels.length > 0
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
          railAnalyticsSlot={
            <RailSummaryPanel stats={railStats} loading={railLoading} error={railError} />
          }
          seaAnalyticsSlot={
            <SeaSummaryPanel stats={seaStats} loading={seaLoading} error={seaError} />
          }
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

      <Footer />
    </div>
  );
}
