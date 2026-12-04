export default function Footer() {
  return (
    <footer className="dashboard-footer">
      <div className="footer-inner">
        <div>
          <strong>NORDRADAR</strong> — Live Nordic Rail &amp; Maritime Traffic Intelligence (No
          weather APIs; 100% live open telemetry).
        </div>
        <div className="footer-links">
          <span>
            Traffic Data:{' '}
            <a href="https://www.digitraffic.fi/en/" target="_blank" rel="noreferrer">
              Source: Fintraffic / digitraffic.fi, license CC 4.0 BY
            </a>
          </span>
          <span>
            Map Tiles: ©{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
              OpenStreetMap
            </a>{' '}
            contributors ©{' '}
            <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">
              CARTO
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
