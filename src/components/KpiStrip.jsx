import { Activity, Gauge, Ship, Train, Zap } from 'lucide-react';

function KpiCard({ title, value, subtitle, icon, tone = 'rail', loading = false }) {
  return (
    <article className="kpi-card">
      <div className="kpi-top">
        <span>{title}</span>
        <span className={`kpi-icon kpi-icon--${tone}`} aria-hidden="true">
          {icon}
        </span>
      </div>
      {loading ? (
        <>
          <span className="skeleton skeleton--value" aria-label="Loading metric" />
          <span className="skeleton skeleton--text" />
        </>
      ) : (
        <>
          <div className="kpi-value">{value}</div>
          <div className="kpi-sub">{subtitle}</div>
        </>
      )}
    </article>
  );
}

export default function KpiStrip({ stats, loading = false }) {
  return (
    <section className="kpi-strip" aria-label="Key Traffic Metrics">
      <KpiCard
        title="Active Trains"
        value={stats.activeTrains ?? '—'}
        subtitle={stats.activeTrainsSub || 'Digitraffic rata GPS feed'}
        icon={<Train size={15} />}
        tone="rail"
        loading={loading}
      />
      <KpiCard
        title="Visible Vessels"
        value={stats.visibleVessels ?? '—'}
        subtitle={stats.visibleVesselsSub || 'Digitraffic meri AIS feed'}
        icon={<Ship size={15} />}
        tone="sea"
        loading={loading}
      />
      <KpiCard
        title="Avg Train Speed"
        value={stats.avgTrainSpeed ?? '—'}
        subtitle={stats.avgTrainSpeedSub || 'Across active moving trains'}
        icon={<Gauge size={15} />}
        tone="rail"
        loading={loading}
      />
      <KpiCard
        title="Peak Train Speed"
        value={stats.peakTrainSpeed ?? '—'}
        subtitle={stats.peakTrainSpeedSub || 'Highest observed GPS velocity'}
        icon={<Zap size={15} />}
        tone="rail"
        loading={loading}
      />
      <KpiCard
        title="Underway Vessels"
        value={stats.underwayVessels ?? '—'}
        subtitle={stats.underwayVesselsSub || 'SOG > 0.5 kt / navStat 0'}
        icon={<Activity size={15} />}
        tone="sea"
        loading={loading}
      />
    </section>
  );
}
