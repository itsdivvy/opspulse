import { useState } from 'react';
import { api } from '../api';
import useApi from '../hooks/useApi';
import { Badge, Empty, ErrorBox } from './ui';

const empty = { service: '', version: '', status: 'success', deployedBy: '', notes: '' };

export default function Deployments() {
  const services = useApi('/services');
  const { data, loading, error, reload } = useApi('/deployments');
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState(null);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post('/deployments', { ...form, deployedBy: form.deployedBy || undefined });
      setForm(empty); setFormError(null); reload();
    } catch (err) { setFormError(err); }
  }

  async function remove(id) {
    try { await api.del(`/deployments/${id}`); reload(); } catch (err) { setFormError(err); }
  }

  return (
    <>
      <form className="panel form" onSubmit={submit}>
        <h3>Log a deployment</h3>
        <select name="service" value={form.service} onChange={set}>
          <option value="">Select service…</option>
          {services.data?.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.environment})</option>)}
        </select>
        <input name="version" placeholder="Version (e.g. v1.4.2)" value={form.version} onChange={set} />
        <select name="status" value={form.status} onChange={set}>
          <option>success</option><option>failed</option><option>rolled-back</option>
        </select>
        <input name="deployedBy" placeholder="Deployed by (default: ci-pipeline)" value={form.deployedBy} onChange={set} />
        <input name="notes" placeholder="Notes (optional)" value={form.notes} onChange={set} />
        <button>Log deployment</button>
        <ErrorBox error={formError} />
      </form>

      <ErrorBox error={error} />
      <Empty loading={loading} items={data} text="No deployments logged yet." />
      {data?.length > 0 && (
        <table>
          <thead><tr><th>When</th><th>Service</th><th>Version</th><th>Result</th><th>By</th><th /></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d._id}>
                <td>{new Date(d.createdAt).toLocaleString()}</td>
                <td>{d.service?.name} <span className="muted">{d.service?.environment}</span></td>
                <td>{d.version}</td><td><Badge value={d.status} /></td><td>{d.deployedBy}</td>
                <td><button className="danger" onClick={() => remove(d._id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
