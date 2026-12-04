import { fireEvent, render, screen } from '@testing-library/react';
import App from './App.jsx';
import KpiStrip from './components/KpiStrip.jsx';

describe('NordRadar Dashboard UI (Chunk 3)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.setAttribute('data-theme', 'dark');
  });

  it('renders header branding, standby status, and all dashboard sections', () => {
    render(<App />);

    const headings = screen.getAllByRole('heading').map((el) => el.textContent);
    expect(headings).toEqual(
      expect.arrayContaining([
        'NORDRADAR',
        'Live Nordic Traffic Radar Map',
        'Railway Analytics',
        'Maritime Analytics',
        'Live Activity Feed',
        'Tracked Units Explorer',
      ])
    );
    expect(screen.getByTestId('connection-status')).toHaveTextContent(/standby/i);
    expect(screen.getByTestId('rail-freshness')).toHaveTextContent(/poll ~3s/i);
    expect(screen.getByTestId('sea-freshness')).toHaveTextContent(/poll ~60s/i);
  });

  it('toggles between dark and light themes cleanly', () => {
    render(<App />);

    const themeBtn = screen.getByRole('button', { name: /switch to light theme/i });
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(screen.getByRole('button', { name: /switch to dark theme/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /switch to dark theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('displays mandatory Digitraffic CC BY 4.0 and map tile attributions in footer', () => {
    render(<App />);

    expect(screen.getByText(/fintraffic \/ digitraffic\.fi, license cc 4\.0 by/i)).toBeInTheDocument();
    expect(screen.getByText(/openstreetmap/i)).toBeInTheDocument();
    expect(screen.getByText(/carto/i)).toBeInTheDocument();
  });

  it('renders loading skeletons in KpiStrip when loading is true', () => {
    render(<KpiStrip stats={{}} loading={true} />);
    const skeletons = screen.getAllByLabelText(/loading metric/i);
    expect(skeletons).toHaveLength(5);
  });
});
