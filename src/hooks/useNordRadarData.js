import { useCallback, useEffect, useRef, useState } from 'react';
import { useLivePolling } from './useLivePolling.js';
import {
  fetchRailwaySnapshot,
  fetchRunningTrainMetadata,
} from '../services/railwayService.js';
import { fetchMaritimeSnapshot, fetchVesselMetadata } from '../services/maritimeService.js';

export const RAIL_POLL_INTERVAL_MS = 3000;
export const SEA_POLL_INTERVAL_MS = 60000;
export const METADATA_TTL_MS = 600000;
const MAX_ACTIVITY_EVENTS = 25;

export function useNordRadarData() {
  const [isPolling, setIsPolling] = useState(true);
  const [trains, setTrains] = useState([]);
  const [vessels, setVessels] = useState([]);
  const [activityEvents, setActivityEvents] = useState([]);

  const railMetadataRef = useRef({ map: null, fetchedAt: 0 });
  const vesselMetadataRef = useRef({ map: null, fetchedAt: 0 });

  const pushActivityEvent = useCallback((event) => {
    setActivityEvents((prev) => [event, ...prev].slice(0, MAX_ACTIVITY_EVENTS));
  }, []);

  const fetchRailWithMeta = useCallback(async (signal) => {
    const now = Date.now();
    if (!railMetadataRef.current.map || now - railMetadataRef.current.fetchedAt > METADATA_TTL_MS) {
      try {
        const map = await fetchRunningTrainMetadata(signal);
        railMetadataRef.current = { map, fetchedAt: Date.now() };
      } catch (err) {
        if (err?.name === 'AbortError') throw err;
      }
    }
    return fetchRailwaySnapshot({
      signal,
      metadataMap: railMetadataRef.current.map,
    });
  }, []);

  const fetchSeaWithMeta = useCallback(async (signal) => {
    const now = Date.now();
    if (
      !vesselMetadataRef.current.map ||
      now - vesselMetadataRef.current.fetchedAt > METADATA_TTL_MS
    ) {
      try {
        const map = await fetchVesselMetadata(signal);
        vesselMetadataRef.current = { map, fetchedAt: Date.now() };
      } catch (err) {
        if (err?.name === 'AbortError') throw err;
      }
    }
    return fetchMaritimeSnapshot({
      signal,
      vesselMetaMap: vesselMetadataRef.current.map,
    });
  }, []);

  const handleRailSuccess = useCallback((snapshot) => {
    setTrains(snapshot.trains);
  }, []);

  const handleSeaSuccess = useCallback((snapshot) => {
    setVessels(snapshot.vessels);
  }, []);

  const railPoller = useLivePolling({
    fetcher: fetchRailWithMeta,
    intervalMs: RAIL_POLL_INTERVAL_MS,
    enabled: isPolling,
    label: 'RAIL',
    onSuccess: handleRailSuccess,
    onEvent: pushActivityEvent,
  });

  const seaPoller = useLivePolling({
    fetcher: fetchSeaWithMeta,
    intervalMs: SEA_POLL_INTERVAL_MS,
    enabled: isPolling,
    label: 'SEA',
    onSuccess: handleSeaSuccess,
    onEvent: pushActivityEvent,
  });

  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    const onVis = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const togglePolling = useCallback(() => {
    setIsPolling((prev) => !prev);
  }, []);

  const refreshNow = useCallback(() => {
    return Promise.allSettled([railPoller.refreshNow(), seaPoller.refreshNow()]);
  }, [railPoller, seaPoller]);

  return {
    isPolling,
    isTabHidden,
    togglePolling,
    refreshNow,
    trains,
    vessels,
    activityEvents,
    railMeta: railPoller.meta,
    railLoading: railPoller.loading,
    railError: railPoller.error,
    seaMeta: seaPoller.meta,
    seaLoading: seaPoller.loading,
    seaError: seaPoller.error,
    isRefreshing: railPoller.isFetching || seaPoller.isFetching,
  };
}
