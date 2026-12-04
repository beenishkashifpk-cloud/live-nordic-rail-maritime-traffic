import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

function mockRailFetch({ locations = SAMPLE_RAIL_LOCATIONS, fail = false } = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if (String(url).includes('graphql')) {
      return new Response(JSON.stringify(SAMPLE_GRAPHQL), { status: 200 });
    }
    if (fail) {
      return new Response('Server error', { status: 503 });
    }
    return new Response(JSON.stringify(locations), { status: 200 });
  });
}

describe('NordRadar Dashboard UI & Railway Integration (Chunk 4)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.setAttribute('data-theme', 'dark');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('loads live railway snapshot and populates KPIs, analytics, and table', async () => {
    mockRailFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('#28')).toBeInTheDocument();
    });

    expect(screen.getByTestId('connection-status')).toHaveTextContent(/live polling/i);
    expect(screen.getByTestId('rail-freshness')).toHaveTextContent('03:00:10Z');
    expect(screen.getAllByText('158 km/h').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('110 km/h')).toBeInTheDocument();
    expect(screen.getByText('#8207 (L)')).toBeInTheDocument();
    expect(screen.getByText(/fintraffic \/ digitraffic\.fi, license cc 4\.0 by/i)).toBeInTheDocument();
  });

  it('renders honest empty state when railway API returns empty array', async () => {
    mockRailFetch({ locations: [] });
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/no active trains reported/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/no active trains found/i)).toBeInTheDocument();
  });

  it('renders error alert and retry button when railway API fails', async () => {
    mockRailFetch({ fail: true });
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/HTTP 503/i);
    });
    expect(screen.getByTestId('connection-status')).toHaveTextContent(/feed unavailable/i);
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
  });

  it('toggles between dark and light themes cleanly', async () => {
    mockRailFetch();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('#28')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /switch to light theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: /switch to dark theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('renders loading skeletons in KpiStrip when loading is true', () => {
    render(<KpiStrip stats={{}} loading={true} />);
    expect(screen.getAllByLabelText(/loading metric/i)).toHaveLength(5);
  });
});
