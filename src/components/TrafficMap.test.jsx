import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="mock-leaflet-map">{children}</div>,
  TileLayer: ({ url }) => <div data-testid="mock-tile-layer" data-url={url} />,
  CircleMarker: ({ center, children }) => (
    <div data-testid="mock-marker" data-lat={center[0]} data-lon={center[1]}>
      {children}
    </div>
  ),
  Popup: ({ children }) => <div data-testid="mock-popup">{children}</div>,
  useMap: () => ({ setView: vi.fn() }),
}));

import TrafficMap from './TrafficMap.jsx';

const TRAINS = [
  {
    id: '28-2026-12-04',
    trainNumber: 28,
    trainCategory: 'Long-distance',
    trainType: 'IC',
    operatorShortCode: 'vr',
    speed: 158,
    lat: 62.6,
    lon: 22.9,
    timestamp: '2026-12-04T03:00:10Z',
  },
  {
    id: '9-2026-12-04',
    trainNumber: 9,
    trainCategory: 'Long-distance',
    trainType: 'IC',
    operatorShortCode: 'vr',
    speed: 0,
    lat: 62.6,
    lon: 29.7,
    timestamp: '2026-12-04T02:59:10Z',
  },
  {
    id: 'bad-coord',
    trainNumber: 999,
    speed: 50,
    lat: 200, // invalid latitude
    lon: 25,
  },
];

const VESSELS = [
  {
    id: 'ais-304217000',
    mmsi: 304217000,
    name: 'KIARA',
    shipCategory: 'Cargo',
    navStatusLabel: 'Underway (Engine)',
    navStat: 0,
    sog: 14.2,
    displayCourse: 120,
    destination: 'FI HEL',
    lat: 60.15,
    lon: 25.18,
  },
  {
    id: 'ais-212006000',
    mmsi: 212006000,
    name: 'FINNSEA',
    shipCategory: 'Tanker',
    navStatusLabel: 'Moored',
    navStat: 5,
    sog: 0,
    displayCourse: 210,
    destination: 'SE STO',
    lat: 60.12,
    lon: 24.9,
  },
];

describe('TrafficMap (Chunk 7)', () => {
  it('filters invalid coordinates and supports Trains, Vessels, and Moving Only filters', () => {
    render(<TrafficMap trains={TRAINS} vessels={VESSELS} theme="dark" />);

    // 2 valid trains + 2 valid vessels = 4 markers (bad-coord ignored)
    expect(screen.getAllByTestId('mock-marker')).toHaveLength(4);
    expect(screen.getByTestId('mock-tile-layer').getAttribute('data-url')).toContain('cartocdn');

    // Toggle Moving Only -> 1 moving train + 1 underway vessel = 2 markers
    fireEvent.click(screen.getByRole('button', { name: /moving only/i }));
    expect(screen.getAllByTestId('mock-marker')).toHaveLength(2);

    // Hide Vessels -> only 1 moving train
    fireEvent.click(screen.getByRole('button', { name: /vessels \(1\)/i }));
    expect(screen.getAllByTestId('mock-marker')).toHaveLength(1);
    expect(screen.getByText(/train #28/i)).toBeInTheDocument();
  });

  it('switches tile layer URL when theme changes to light', () => {
    render(<TrafficMap trains={TRAINS} vessels={VESSELS} theme="light" />);
    expect(screen.getByTestId('mock-tile-layer').getAttribute('data-url')).toContain(
      'openstreetmap'
    );
  });
});
