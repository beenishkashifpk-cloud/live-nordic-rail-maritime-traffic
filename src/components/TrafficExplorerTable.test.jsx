import { fireEvent, render, screen } from '@testing-library/react';
import TrafficExplorerTable from './TrafficExplorerTable.jsx';

const TRAINS = [
  {
    id: '28-1',
    trainNumber: 28,
    trainCategory: 'Long-distance',
    trainType: 'IC',
    commuterLineId: '',
    speed: 155,
    lat: 62.6,
    lon: 22.9,
    timestamp: '2026-12-04T06:00:00Z',
  },
  {
    id: '8207-1',
    trainNumber: 8207,
    trainCategory: 'Commuter',
    trainType: 'HL',
    commuterLineId: 'L',
    speed: 64,
    lat: 60.2,
    lon: 24.8,
    timestamp: '2026-12-04T06:00:00Z',
  },
];

const VESSELS = [
  {
    id: 'ais-1',
    mmsi: 230639000,
    name: 'TALLINK STAR',
    shipCategory: 'Passenger',
    navStatusLabel: 'Underway (Engine)',
    sog: 21.5,
    displayCourse: 185,
    destination: 'EE TLL',
  },
  {
    id: 'ais-2',
    mmsi: 304217000,
    name: 'KIARA',
    shipCategory: 'Cargo',
    navStatusLabel: 'Moored',
    sog: 0,
    displayCourse: null,
    destination: 'FI HEL',
  },
];

describe('TrafficExplorerTable (Chunk 10)', () => {
  it('filters trains and vessels by search query and handles empty search results', () => {
    render(<TrafficExplorerTable trains={TRAINS} vessels={VESSELS} />);

    expect(screen.getByText('#28')).toBeInTheDocument();
    expect(screen.getByText('#8207 (L)')).toBeInTheDocument();

    const search = screen.getByRole('searchbox', { name: /filter tracked units/i });
    fireEvent.change(search, { target: { value: 'commuter' } });

    expect(screen.queryByText('#28')).not.toBeInTheDocument();
    expect(screen.getByText('#8207 (L)')).toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'nonexistent-xyz' } });
    expect(screen.getByText(/no active trains found/i)).toBeInTheDocument();

    fireEvent.change(search, { target: { value: '' } });
    fireEvent.click(screen.getByRole('tab', { name: /vessels \(2\)/i }));
    expect(screen.getByText('TALLINK STAR')).toBeInTheDocument();
    expect(screen.getByText('21.5 kt')).toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'tallinn' } });
    expect(screen.getByText(/no vessels found/i)).toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'EE TLL' } });
    expect(screen.getByText('TALLINK STAR')).toBeInTheDocument();
    expect(screen.queryByText('KIARA')).not.toBeInTheDocument();
  });
});
