import { parseRetryAfterMs } from '../utils/formatters.js';

export const DIGITRAFFIC_USER_AGENT = 'NordRadar/1.0';
const DEFAULT_TIMEOUT_MS = 12000;

export class ApiError extends Error {
  constructor(message, { status = 0, retryAfterMs = null, code = 'API_ERROR' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryAfterMs = retryAfterMs;
    this.code = code;
  }
}

export async function fetchDigitrafficJson(url, options = {}) {
  const { method = 'GET', body = null, headers = {}, signal, timeoutMs = DEFAULT_TIMEOUT_MS } =
    options;

  const controller = new AbortController();
  const abortExternal = () => controller.abort(signal?.reason);

  if (signal) {
    if (signal.aborted) {
      controller.abort(signal.reason);
    } else {
      signal.addEventListener('abort', abortExternal, { once: true });
    }
  }

  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort(new DOMException('Request timeout', 'TimeoutError'));
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      body,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Digitraffic-User': DIGITRAFFIC_USER_AGENT,
        ...headers,
      },
    });

    if (response.status === 429) {
      const retryAfterMs = parseRetryAfterMs(response.headers.get('Retry-After'));
      throw new ApiError('Digitraffic rate limit reached (HTTP 429). Backing off.', {
        status: 429,
        retryAfterMs,
        code: 'RATE_LIMITED',
      });
    }

    if (!response.ok) {
      throw new ApiError(`Digitraffic request failed with HTTP ${response.status}`, {
        status: response.status,
        code: 'HTTP_ERROR',
      });
    }

    return await response.json();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (timedOut) {
      throw new ApiError(`Request timed out after ${timeoutMs}ms`, {
        status: 408,
        code: 'TIMEOUT',
      });
    }
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(err?.message || 'Network request failed', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', abortExternal);
    }
  }
}
