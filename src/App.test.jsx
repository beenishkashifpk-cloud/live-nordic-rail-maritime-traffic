import { render, screen } from '@testing-library/react';
import App from './App.jsx';

describe('App foundation', () => {
  it('renders the NordRadar foundation shell', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /nordradar/i })).toBeInTheDocument();
  });
});
