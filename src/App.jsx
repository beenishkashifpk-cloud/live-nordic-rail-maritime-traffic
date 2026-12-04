import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import FreshnessBar from './components/FreshnessBar.jsx';
import KpiStrip from './components/KpiStrip.jsx';
import DashboardPanels from './components/DashboardPanels.jsx';
import Footer from './components/Footer.jsx';

const INITIAL_META = {
  lastFetch: null,
  sourceTimestamp: null,
  pollCount: 0,
  freshCount: 0,
};

function getInitialTheme() {
  try {
    const saved = window.localStorage.getItem('nordradar-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('nordradar-theme', theme);
    } catch {
      // Ignore storage access restrictions
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="dashboard-app">
      <Header
        connectionState="standby"
        isPolling={false}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="dashboard-container">
        <FreshnessBar railMeta={INITIAL_META} seaMeta={INITIAL_META} />

        <KpiStrip
          stats={{
            activeTrains: '—',
            visibleVessels: '—',
            avgTrainSpeed: '—',
            peakTrainSpeed: '—',
            underwayVessels: '—',
          }}
        />

        <DashboardPanels />
      </main>

      <Footer />
    </div>
  );
}
