import { act, renderHook } from '@testing-library/react';
import { useLivePolling } from './useLivePolling.js';
import { ApiError } from '../services/digitrafficClient.js';

describe('useLivePolling (Chunk 6)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('starts polling immediately, tracks fresh vs unchanged responses, and cleans up on unmount', async () => {
    let callIdx = 0;
    const fetcher = vi.fn(async () => {
      callIdx += 1;
      const ts = callIdx <= 2 ? '2026-12-04T05:00:00Z' : '2026-12-04T05:00:06Z';
      return {
        latestTimestamp: ts,
        fingerprint: ts,
        fetchedAt: '2026-12-04T05:00:06Z',
      };
    });

    const { result, unmount } = renderHook(() =>
      useLivePolling({ fetcher, intervalMs: 3000, enabled: true, label: 'RAIL' })
    );

    // Flush initial microtask poll
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current.meta.pollCount).toBe(1);
    expect(result.current.meta.freshCount).toBe(1);
    expect(result.current.meta.lastStatus).toBe('fresh');

    // Second tick returns identical fingerprint -> unchanged
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.meta.pollCount).toBe(2);
    expect(result.current.meta.freshCount).toBe(1);
    expect(result.current.meta.unchangedCount).toBe(1);
    expect(result.current.meta.lastStatus).toBe('unchanged');

    // Third tick returns new fingerprint -> fresh
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(result.current.meta.freshCount).toBe(2);
    expect(result.current.meta.lastStatus).toBe('fresh');

    // Unmount clears timers so no additional calls occur
    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(9000);
    });
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('prevents overlapping in-flight requests when a fetch takes longer than intervalMs', async () => {
    let resolveSlow;
    const fetcher = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveSlow = resolve;
        })
    );

    renderHook(() =>
      useLivePolling({ fetcher, intervalMs: 3000, enabled: true, label: 'RAIL' })
    );

    await act(async () => {
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Advance past 2 intervals while the first request is still pending
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6500);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveSlow({ latestTimestamp: '2026-12-04T05:01:00Z', fingerprint: 'fp-1' });
      await Promise.resolve();
    });
  });

  it('handles HTTP 429 by respecting Retry-After backoff via setTimeout', async () => {
    let attempt = 0;
    const fetcher = vi.fn(async () => {
      attempt += 1;
      if (attempt === 1) {
        throw new ApiError('Rate limited', {
          status: 429,
          retryAfterMs: 10000,
          code: 'RATE_LIMITED',
        });
      }
      return { latestTimestamp: '2026-12-04T05:02:00Z', fingerprint: 'recovered' };
    });

    const { result } = renderHook(() =>
      useLivePolling({ fetcher, intervalMs: 3000, enabled: true, label: 'RAIL' })
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(result.current.meta.lastStatus).toBe('rate-limit');
    expect(result.current.meta.backoffSeconds).toBe(10);

    // Regular 3s intervals inside backoff window should NOT fire
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Reaching 10s Retry-After triggers scheduled retry and recovers
    await act(async () => {
      await vi.advanceTimersByTimeAsync(4500);
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.current.meta.lastStatus).toBe('fresh');
    expect(result.current.error).toBeNull();
  });

  it('pauses interval polling when document becomes hidden and resumes on visible', async () => {
    const fetcher = vi.fn(async () => ({
      latestTimestamp: '2026-12-04T05:03:00Z',
      fingerprint: `fp-${Date.now()}`,
    }));

    renderHook(() =>
      useLivePolling({ fetcher, intervalMs: 3000, enabled: true, label: 'RAIL' })
    );

    await act(async () => {
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Hide tab -> no polls during 9 seconds
    await act(async () => {
      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.advanceTimersByTimeAsync(9000);
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Reveal tab -> immediate resume fetch
    await act(async () => {
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
