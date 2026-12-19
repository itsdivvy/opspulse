import useApi from '../hooks/useApi';
import { ErrorBox } from './ui';

const money = (n) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);

export default function Dashboard() {
  const { data: s, loading, error } = useApi('/stats');
  if (loading && !s) return <p className="muted">Loading…</p>;
  if (error) return <ErrorBox error={error} />;

  const open = s.openIncidentsBySeverity;
  const openTotal = Object.values(open).reduce((a, b) => a + b, 0);
  const maxCost = Math.max(1, ...s.costByProvider.map((c) => c.cost));

  return (
    <>
      <div className="cards">
        <Card label="Services" value={s.totalServices} />
        <Card label="Monthly cloud cost" value={money(s.totalMonthlyCost)} />
        <Card label="Deploy success (30d)" value={s.deploymentSuccessRate === null ? '–' : `${s.deploymentSuccessRate}%`} />
        <Card label="Mean time to resolve" value={s.mttrMinutes === null ? '–' : `${s.mttrMinutes} min`} />
        <Card label="Open incidents" value={openTotal} warn={openTotal > 0} />
      </div>

      <div className="grid2">
        <section className="panel">
          <h3>Service health</h3>
          {['healthy', 'degraded', 'down'].map((k) => (
            <p key={k}><span className={`badge ${k}`}>{k}</span> {s.servicesByStatus[k] || 0}</p>
          ))}
        </section>

        <section className="panel">
          <h3>Cost by cloud provider</h3>
          {s.costByProvider.length === 0 && <p className="muted">No services yet.</p>}
          {s.costByProvider.map((c) => (
            <div key={c.provider} className="bar-row">
              <span>{c.provider} ({c.services})</span>
              <div className="bar"><div style={{ width: `${(c.cost / maxCost) * 100}%` }} /></div>
              <span>{money(c.cost)}</span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}

const Card = ({ label, value, warn }) => (
  <div className={`card ${warn ? 'warn' : ''}`}><div className="value">{value}</div><div className="muted">{label}</div></div>
);
