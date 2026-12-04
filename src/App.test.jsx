import { fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="mock-leaflet-map">{children}</div>,
  TileLayer: () => <div data-testid="mock-tile-layer" />,
  CircleMarker: ({ children }) => <div data-testid="mock-marker">{children}</div>,
  Popup: ({ children }) => <div>{children}</div>,
  useMap: () => ({ setView: vi.fn() }),
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }) => (
      <div data-testid="mock-recharts-container" style={{ width: 320, height: 160 }}>
        {children}
      </div>
    ),
  };
});

import App from './App.jsx';
import KpiStrip from './components/KpiStrip.jsx';

const SAMPLE_RAIL_LOCATIONS = [
  {
    trainNumber: 28,
    departureDate: '2026-12-04',
    speed: 158,
    timestamp: '2026-12-04T03:00:10.000Z',
    isGpsLocation: true,
    accuracy: 0,
    location: { type: 'Point', coordinates: [22.936, 62.676] },
  },
  {
    trainNumber: 8207,
    departureDate: '2026-12-04',
    speed: 62,
    timestamp: '2026-12-04T03:00:05.000Z',
    isGpsLocation: true,
    accuracy: 0,
    location: { type: 'Point', coordinates: [24.839, 60.219] },
  },
];

const SAMPLE_GRAPHQL = {
  data: {
    currentlyRunningTrains: [
      {
        trainNumber: 28,
        departureDate: '2026-12-04',
        commuterLineid: '',
        trainType: { name: 'IC', trainCategory: { name: 'Long-distance' } },
        operator: { shortCode: 'vr' },
      },
      {
        trainNumber: 8207,
        departureDate: '2026-12-04',
        commuterLineid: 'L',
        trainType: { name: 'HL', trainCategory: { name: 'Commuter' } },
        operator: { shortCode: 'vr' },
      },
    ],
  },
};

const SAMPLE_AIS_LOCATIONS = {
  type: 'FeatureCollection',
  dataUpdatedTime: '2026-12-04T03:00:00Z',
  features: [
    {
      mmsi: 304217000,
      geometry: { type: 'Point', coordinates: [25.18, 60.15] },
      properties: { sog: 14.2, cog: 120, heading: 121, navStat: 0 },
    },
    {
      mmsi: 212006000,
      geometry: { type: 'Point', coordinates: [24.9, 60.12] },
      properties: { sog: 0.0, cog: 210, heading: 511, navStat: 5 },
    },
  ],
};

const SAMPLE_AIS_VESSELS = [
  { mmsi: 304217000, name: 'KIARA', shipType: 70, destination: 'FI HEL' },
  { mmsi: 212006000, name: 'FINNSEA', shipType: 80, destination: 'SE STO' },
];

function mockApis({
  railLocations = SAMPLE_RAIL_LOCATIONS,
  aisLocations = SAMPLE_AIS_LOCATIONS,
  failRail = false,
  failSea = false,
} = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const u = String(url);
    if (u.includes('graphql')) {
      return new Response(JSON.stringify(SAMPLE_GRAPHQL), { status: 200 });
    }
    if (u.includes('train-locations')) {
      if (failRail) return new Response('Server error', { status: 503 });
      return new Response(JSON.stringify(railLocations), { status: 200 });
    }
    if (u.includes('ais/v1/vessels')) {
      return new Response(JSON.stringify(SAMPLE_AIS_VESSELS), { status: 200 });
    }
    if (u.includes('ais/v1/locations')) {
      if (failSea) return new Response('AIS down', { status: 502 });
      return new Response(JSON.stringify(aisLocations), { status: 200 });
    }
    return new Response('Not found', { status: 404 });
  });
}

describe('NordRadar Dashboard — Rail & Maritime Integration (Chunk 5)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.setAttribute('data-theme', 'dark');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads both railway and maritime snapshots and supports Vessels tab switch', async () => {
    mockApis();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('#28')).toBeInTheDocument();
      expect(screen.getByTestId('sea-freshness')).toHaveTextContent('03:00:00Z');
    });

    expect(screen.getByTestId('connection-status')).toHaveTextContent(/live polling/i);
    expect(screen.getByTestId('rail-freshness')).toHaveTextContent('03:00:10Z');
    expect(screen.getAllByText('158 km/h').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('110 km/h')).toBeInTheDocument();
    expect(screen.getByText('#8207 (L)')).toBeInTheDocument();
    expect(screen.getAllByText('14.2 kt').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('tab', { name: /vessels \(2\)/i }));
    expect(screen.getAllByText('KIARA').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('FI HEL')).toBeInTheDocument();
    expect(screen.getAllByText(/new telemetry detected/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/geographic corridor activity/i)).toBeInTheDocument();
    expect(screen.getByText(/100% of tracked trains \(2\/2\)/i)).toBeInTheDocument();
  });

  it('pauses and resumes automatic polling via header control', async () => {
    mockApis();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('#28')).toBeInTheDocument();
      expect(screen.getByTestId('sea-freshness')).toHaveTextContent('03:00:00Z');
    });

    fireEvent.click(screen.getByRole('button', { name: /pause automatic polling/i }));
    expect(screen.getByTestId('connection-status')).toHaveTextContent(/polling paused/i);
    expect(screen.getByText(/automatic polling paused\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /resume automatic polling/i }));
    await waitFor(() => {
      expect(screen.getByTestId('connection-status')).toHaveTextContent(/live polling/i);
      expect(screen.getByTestId('rail-freshness')).toHaveTextContent('1/2');
      expect(screen.getByTestId('rail-freshness')).toHaveTextContent(/cached \(no change\)/i);
    });
    expect(screen.getByRole('link', { name: /skip to dashboard content/i })).toBeInTheDocument();
  });

  it('renders honest empty state when both feeds return empty sets', async () => {
    mockApis({
      railLocations: [],
      aisLocations: { type: 'FeatureCollection', dataUpdatedTime: null, features: [] },
    });
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/no active trains reported/i)).toBeInTheDocument();
      expect(screen.getByText(/no vessels reported/i)).toBeInTheDocument();
    });
  });

  it('renders degraded state when maritime fails while railway succeeds', async () => {
    mockApis({ failSea: true });
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/HTTP 502/i);
    });
    expect(screen.getByTestId('connection-status')).toHaveTextContent(/rate limited \/ retrying/i);
    expect(screen.getByText('#28')).toBeInTheDocument();
  });

  it('toggles between dark and light themes cleanly', async () => {
    mockApis();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('#28')).toBeInTheDocument();
      expect(screen.getByTestId('sea-freshness')).toHaveTextContent('03:00:00Z');
    });

    fireEvent.click(screen.getByRole('button', { name: /switch to light theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('renders loading skeletons in KpiStrip when loading is true', () => {
    render(<KpiStrip stats={{}} loading={true} />);
    expect(screen.getAllByLabelText(/loading metric/i)).toHaveLength(5);
  });
});
