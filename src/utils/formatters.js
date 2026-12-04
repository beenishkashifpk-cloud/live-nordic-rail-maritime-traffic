export function isValidCoordinate(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function formatTimeShort(isoOrMs) {
  if (!isoOrMs) return '—';
  const date = typeof isoOrMs === 'number' ? new Date(isoOrMs) : new Date(isoOrMs);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toISOString().slice(11, 19) + 'Z';
}

export function formatSpeedKmh(speed) {
  if (typeof speed !== 'number' || !Number.isFinite(speed)) return '—';
  return `${Math.round(speed)} km/h`;
}

export function formatSpeedKnots(sog) {
  if (typeof sog !== 'number' || !Number.isFinite(sog)) return '—';
  return `${sog.toFixed(1)} kt`;
}

export function parseRetryAfterMs(headerValue) {
  if (!headerValue) return null;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }
  const targetMs = Date.parse(headerValue);
  if (!Number.isNaN(targetMs)) {
    return Math.max(0, targetMs - Date.now());
  }
  return null;
}
