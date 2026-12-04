import { Activity, BarChart3, Compass, ListFilter, Ship, Train } from 'lucide-react';

export default function DashboardPanels({
  mapSlot,
  railAnalyticsSlot,
  seaAnalyticsSlot,
  insightsSlot,
  feedSlot,
  tableSlot,
}) {
  return (
    <>
      <section className="main-grid" aria-label="Map and Traffic Analytics">
        <article className="panel-card">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <Compass size={16} aria-hidden="true" />
              <h2 className="panel-title">Live Nordic Traffic Radar Map</h2>
            </div>
            <span className="panel-subtitle">Finland Rail Network &amp; Baltic AIS Waters</span>
          </div>
          {mapSlot || (
            <div className="map-stage-body">
              <div className="empty-state">
                <div className="empty-state-icon" aria-hidden="true">
                  <Compass size={20} />
                </div>
                <h3>Interactive Map Ready for Integration</h3>
                <p>
                  Leaflet viewport reserved for live train coordinates and maritime AIS vessel
                  tracks (Chunk 7).
                </p>
              </div>
            </div>
          )}
        </article>

        <div className="analytics-stack">
          <article className="panel-card">
            <div className="panel-header">
              <div className="panel-title-wrap">
                <Train size={16} aria-hidden="true" />
                <h2 className="panel-title">Railway Analytics</h2>
              </div>
              <span className="panel-subtitle">Speed &amp; category breakdown</span>
            </div>
            <div className="panel-body">
              {railAnalyticsSlot || (
                <div className="empty-state">
                  <div className="empty-state-icon" aria-hidden="true">
                    <BarChart3 size={20} />
                  </div>
                  <h3>Awaiting Railway Feed</h3>
                  <p>
                    Speed distribution and train category insights will populate once the
                    Digitraffic rail module connects.
                  </p>
                </div>
              )}
            </div>
          </article>

          <article className="panel-card">
            <div className="panel-header">
              <div className="panel-title-wrap">
                <Ship size={16} aria-hidden="true" />
                <h2 className="panel-title">Maritime Analytics</h2>
              </div>
              <span className="panel-subtitle">Vessel types &amp; speed bands</span>
            </div>
            <div className="panel-body">
              {seaAnalyticsSlot || (
                <div className="empty-state">
                  <div className="empty-state-icon" aria-hidden="true">
                    <Ship size={20} />
                  </div>
                  <h3>Awaiting Maritime AIS Feed</h3>
                  <p>
                    Vessel classification and speed-over-ground insights will populate once the
                    Digitraffic AIS module connects.
                  </p>
                </div>
              )}
            </div>
          </article>
        </div>
      </section>

      {insightsSlot}

      <section className="secondary-grid" aria-label="Live Activity and Detailed Traffic Tables">
        <article className="panel-card">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <Activity size={16} aria-hidden="true" />
              <h2 className="panel-title">Live Activity Feed</h2>
            </div>
            <span className="panel-subtitle">Poll deltas &amp; freshness log</span>
          </div>
          <div className="panel-body">
            {feedSlot || (
              <div className="empty-state">
                <h3>No Activity Events Yet</h3>
                <p>
                  Fresh API responses, unchanged cache hits, and rate-limit events will appear here
                  in real time.
                </p>
              </div>
            )}
          </div>
        </article>

        <article className="panel-card">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <ListFilter size={16} aria-hidden="true" />
              <h2 className="panel-title">Tracked Units Explorer</h2>
            </div>
            <span className="panel-subtitle">Searchable trains &amp; vessels</span>
          </div>
          <div className="panel-body">
            {tableSlot || (
              <div className="empty-state">
                <h3>No Tracked Units Loaded</h3>
                <p>
                  Live train numbers, categories, speeds, and AIS vessel destinations will render
                  here.
                </p>
              </div>
            )}
          </div>
        </article>
      </section>
    </>
  );
}
