import { memo, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { formatSpeedKmh, formatSpeedKnots, formatTimeShort, isValidCoordinate } from '../utils/formatters.js';

const VIEW_PRESETS = {
  nordic: { label: 'All Finland & Baltic', center: [62.2, 24.8], zoom: 5 },
  helsinki: { label: 'Helsinki & Gulf', center: [60.15, 25.0], zoom: 8 },
  central: { label: 'Tampere–Kuopio', center: [62.1, 25.6], zoom: 7 },
};

function FlyToPresetButton({ preset, active, onSelect }) {
  const map = useMap();
  return (
    <button
      type="button"
      className={`map-chip ${active ? 'map-chip--active' : ''}`}
      onClick={() => {
        map.setView(preset.center, preset.zoom, { animate: true });
        onSelect();
      }}
    >
      {preset.label}
    </button>
  );
}

function TrafficMap({
  trains = [],
  vessels = [],
  theme = 'dark',
  loading = false,
}) {
  const [showTrains, setShowTrains] = useState(true);
  const [showVessels, setShowVessels] = useState(true);
  const [movingOnly, setMovingOnly] = useState(false);
  const [activePreset, setActivePreset] = useState('nordic');

  const visibleTrains = useMemo(() => {
    if (!showTrains) return [];
    return trains.filter(
      (t) => isValidCoordinate(t.lat, t.lon) && (!movingOnly || t.speed > 0)
    );
  }, [trains, showTrains, movingOnly]);

  const visibleVessels = useMemo(() => {
    if (!showVessels) return [];
    return vessels.filter(
      (v) =>
        isValidCoordinate(v.lat, v.lon) &&
        (!movingOnly || v.sog > 0.5 || v.navStat === 0 || v.navStat === 8)
    );
  }, [vessels, showVessels, movingOnly]);

  const tileConfig =
    theme === 'light'
      ? {
          url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
          attribution: '&copy; OpenStreetMap contributors',
        }
      : {
          url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
        };

  return (
    <div className="traffic-map-shell">
      <div className="map-toolbar" role="toolbar" aria-label="Map layer filters">
        <div className="map-filter-group">
          <button
            type="button"
            className={`map-chip ${showTrains ? 'map-chip--rail' : ''}`}
            aria-pressed={showTrains}
            onClick={() => setShowTrains((prev) => !prev)}
          >
            Trains ({visibleTrains.length})
          </button>
          <button
            type="button"
            className={`map-chip ${showVessels ? 'map-chip--sea' : ''}`}
            aria-pressed={showVessels}
            onClick={() => setShowVessels((prev) => !prev)}
          >
            Vessels ({visibleVessels.length})
          </button>
          <button
            type="button"
            className={`map-chip ${movingOnly ? 'map-chip--active' : ''}`}
            aria-pressed={movingOnly}
            onClick={() => setMovingOnly((prev) => !prev)}
          >
            Moving Only
          </button>
        </div>
      </div>

      <div className="map-canvas-wrap">
        {loading && trains.length === 0 && vessels.length === 0 && (
          <div className="map-loading-overlay">Loading live rail &amp; AIS coordinates...</div>
        )}

        <MapContainer
          center={VIEW_PRESETS.nordic.center}
          zoom={VIEW_PRESETS.nordic.zoom}
          preferCanvas={true}
          className="leaflet-radar-map"
          scrollWheelZoom={true}
        >
          <TileLayer key={theme} url={tileConfig.url} attribution={tileConfig.attribution} />

          <div className="map-preset-overlay">
            {Object.entries(VIEW_PRESETS).map(([key, preset]) => (
              <FlyToPresetButton
                key={key}
                preset={preset}
                active={activePreset === key}
                onSelect={() => setActivePreset(key)}
              />
            ))}
          </div>

          {visibleVessels.map((v) => {
            const isUnderway = v.sog > 0.5 || v.navStat === 0 || v.navStat === 8;
            return (
              <CircleMarker
                key={v.id}
                center={[v.lat, v.lon]}
                radius={isUnderway ? 4.5 : 3.2}
                pathOptions={{
                  color: isUnderway ? '#2dd4bf' : '#64748b',
                  fillColor: isUnderway ? '#2dd4bf' : '#475569',
                  fillOpacity: isUnderway ? 0.78 : 0.45,
                  weight: 1.2,
                }}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>{v.name}</strong>
                    <div className="mono">MMSI {v.mmsi}</div>
                    <div>Type: {v.shipCategory}</div>
                    <div>Status: {v.navStatusLabel}</div>
                    <div>SOG: {formatSpeedKnots(v.sog)}</div>
                    <div>
                      Course: {v.displayCourse !== null ? `${Math.round(v.displayCourse)}°` : '—'}
                    </div>
                    <div>Destination: {v.destination}</div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {visibleTrains.map((t) => {
            const isMoving = t.speed > 0;
            return (
              <CircleMarker
                key={t.id}
                center={[t.lat, t.lon]}
                radius={isMoving ? 6 : 4.5}
                pathOptions={{
                  color: isMoving ? '#38bdf8' : '#94a3b8',
                  fillColor: isMoving ? '#38bdf8' : '#64748b',
                  fillOpacity: isMoving ? 0.9 : 0.6,
                  weight: 1.5,
                }}
              >
                <Popup>
                  <div className="map-popup">
                    <strong>
                      Train #{t.trainNumber}
                      {t.commuterLineId ? ` (${t.commuterLineId})` : ''}
                    </strong>
                    <div>Category: {t.trainCategory}</div>
                    <div>Type: {t.trainType || '—'}</div>
                    <div>Operator: {(t.operatorShortCode || '—').toUpperCase()}</div>
                    <div>Speed: {formatSpeedKmh(t.speed)}</div>
                    <div>GPS Time: {formatTimeShort(t.timestamp)}</div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>

        <div className="map-legend" aria-label="Map symbol legend">
          <span className="legend-item">
            <span className="legend-dot legend-dot--rail" /> Moving Train
          </span>
          <span className="legend-item">
            <span className="legend-dot legend-dot--sea" /> Underway Vessel
          </span>
          <span className="legend-item">
            <span className="legend-dot legend-dot--idle" /> Stopped / Moored
          </span>
        </div>
      </div>
    </div>
  );
}

export default memo(TrafficMap);
