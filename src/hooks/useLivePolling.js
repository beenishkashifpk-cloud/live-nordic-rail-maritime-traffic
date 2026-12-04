import { useCallback, useEffect, useRef, useState } from 'react';
import { formatTimeShort } from '../utils/formatters.js';

const MAX_BACKOFF_MS = 120000;

export function useLivePolling({
  fetcher,
  intervalMs,
  enabled = true,
  label = 'Feed',
  onSuccess,
  onEvent,
}) {
  const [meta, setMeta] = useState({
    lastFetch: null,
    sourceTimestamp: null,
    pollCount: 0,
    freshCount: 0,
    unchangedCount: 0,
    lastStatus: 'idle',
    backoffSeconds: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFetching, setIsFetching] = useState(false);

  const fetcherRef = useRef(fetcher);
  const onSuccessRef = useRef(onSuccess);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    fetcherRef.current = fetcher;
  }, [fetcher]);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const inFlightRef = useRef(false);
  const lastFingerprintRef = useRef(null);
  const consecutiveErrorsRef = useRef(0);
  const backoffUntilRef = useRef(0);
  const abortRef = useRef(null);
  const retryTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const executePollRef = useRef(null);

  const executePoll = useCallback(
    async ({ force = false } = {}) => {
      if (!mountedRef.current) return;
      if (inFlightRef.current) return;

      const now = Date.now();
      if (!force && backoffUntilRef.current > now) {
        return;
      }

      inFlightRef.current = true;
      setIsFetching(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const snapshot = await fetcherRef.current(controller.signal);
        if (!mountedRef.current || controller.signal.aborted) return;

        consecutiveErrorsRef.current = 0;
        backoffUntilRef.current = 0;

        const isFresh = snapshot.fingerprint !== lastFingerprintRef.current;
        lastFingerprintRef.current = snapshot.fingerprint;

        const fetchClock = formatTimeShort(snapshot.fetchedAt || new Date().toISOString());
        const sourceClock = formatTimeShort(snapshot.latestTimestamp);

        if (isFresh) {
          onSuccessRef.current?.(snapshot, { isFresh });
        }
        setError(null);
        setLoading(false);

        setMeta((prev) => ({
          lastFetch: fetchClock,
          sourceTimestamp: sourceClock,
          pollCount: prev.pollCount + 1,
          freshCount: prev.freshCount + (isFresh ? 1 : 0),
          unchangedCount: prev.unchangedCount + (isFresh ? 0 : 1),
          lastStatus: isFresh ? 'fresh' : 'unchanged',
          backoffSeconds: 0,
        }));

        onEventRef.current?.({
          id: `${label}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          source: label,
          status: isFresh ? 'fresh' : 'unchanged',
          fetchedAt: fetchClock,
          sourceTimestamp: sourceClock,
          detail: isFresh
            ? `New telemetry detected (source ${sourceClock})`
            : `Cached response unchanged (source ${sourceClock})`,
        });
      } catch (err) {
        if (!mountedRef.current || err?.name === 'AbortError') return;

        consecutiveErrorsRef.current += 1;
        const isRateLimit = err?.status === 429 || err?.code === 'RATE_LIMITED';
        const computedBackoffMs = Math.min(
          MAX_BACKOFF_MS,
          err?.retryAfterMs ??
            Math.max(intervalMs, 5000) * Math.pow(2, Math.min(consecutiveErrorsRef.current - 1, 4))
        );

        backoffUntilRef.current = Date.now() + computedBackoffMs;
        const backoffSeconds = Math.ceil(computedBackoffMs / 1000);

        setError(err?.message || `${label} request failed.`);
        setLoading(false);

        setMeta((prev) => ({
          ...prev,
          pollCount: prev.pollCount + 1,
          lastStatus: isRateLimit ? 'rate-limit' : 'error',
          backoffSeconds,
        }));

        onEventRef.current?.({
          id: `${label}-err-${Date.now()}`,
          source: label,
          status: isRateLimit ? 'rate-limit' : 'error',
          fetchedAt: formatTimeShort(new Date().toISOString()),
          sourceTimestamp: '—',
          detail: `${err?.message || 'Fetch error'} (retry in ${backoffSeconds}s)`,
        });

        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(() => {
          if (mountedRef.current && enabled && !document.hidden) {
            void executePollRef.current?.({ force: true });
          }
        }, computedBackoffMs);
      } finally {
        inFlightRef.current = false;
        if (mountedRef.current) {
          setIsFetching(false);
        }
      }
    },
    [enabled, intervalMs, label]
  );

  useEffect(() => {
    executePollRef.current = executePoll;
  }, [executePoll]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      clearTimeout(retryTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      abortRef.current?.abort();
      clearTimeout(retryTimerRef.current);
      return undefined;
    }

    let intervalId = null;

    const startPolling = () => {
      clearInterval(intervalId);
      if (document.hidden) return;
      void Promise.resolve().then(() => {
        if (mountedRef.current && enabled && !document.hidden) {
          void executePoll();
        }
      });
      intervalId = setInterval(() => {
        if (!document.hidden) {
          void executePoll();
        }
      }, intervalMs);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearInterval(intervalId);
        intervalId = null;
      } else {
        startPolling();
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      clearTimeout(retryTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, executePoll, intervalMs]);

  const refreshNow = useCallback(() => {
    backoffUntilRef.current = 0;
    clearTimeout(retryTimerRef.current);
    return executePoll({ force: true });
  }, [executePoll]);

  return {
    meta,
    loading,
    error,
    isFetching,
    refreshNow,
  };
}
