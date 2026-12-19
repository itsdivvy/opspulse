import { useState } from 'react';
import { api } from '../api';
import useApi from '../hooks/useApi';
import { Badge, Empty, ErrorBox } from './ui';

const empty = { name: '', environment: 'production', cloudProvider: 'aws', owner: '', monthlyCost: 0 };

export default function Services() {
  const [env, setEnv] = useState('');
  const { data, loading, error, reload } = useApi(`/services${env ? `?environment=${env}` : ''}`);
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState(null);

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post('/services', { ...form, monthlyCost: Number(form.monthlyCost) });
      setForm(empty); setFormError(null); reload();
    } catch (err) { setFormError(err); }
  }

  async function remove(s) {
    if (!window.confirm(`Delete "${s.name}"? Its deployments and incidents are deleted too.`)) return;
    try { await api.del(`/services/${s._id}`); reload(); } catch (err) { setFormError(err); }
  }

  return (
    <>
      <form className="panel form" onSubmit={submit}>
        <h3>Register a service</h3>
        <input name="name" placeholder="Service name (e.g. payments-api)" value={form.name} onChange={set} />
        <select name="environment" value={form.environment} onChange={set}>
          <option>production</option><option>staging</option><option>dev</option>
        </select>
        <select name="cloudProvider" value={form.cloudProvider} onChange={set}>
          <option>aws</option><option>azure</option><option>gcp</option><option>on-prem</option>
        </select>
        <input name="owner" placeholder="Owner / team" value={form.owner} onChange={set} />
        <input name="monthlyCost" type="number" min="0" step="1" placeholder="Monthly cost (USD)" value={form.monthlyCost} onChange={set} />
        <button>Add service</button>
        <ErrorBox error={formError} />
      </form>

      <div className="toolbar">
        <label>Environment:{' '}
          <select value={env} onChange={(e) => setEnv(e.target.value)}>
            <option value="">all</option><option>production</option><option>staging</option><option>dev</option>
          </select>
        </label>
      </div>

      <ErrorBox error={error} />
      <Empty loading={loading} items={data} text="No services yet. Add your first one above." />
      {data?.length > 0 && (
        <table>
          <thead><tr><th>Name</th><th>Env</th><th>Cloud</th><th>Owner</th><th>Cost/mo</th><th>Health</th><th /></tr></thead>
          <tbody>
            {data.map((s) => (
              <tr key={s._id}>
                <td>{s.name}</td><td>{s.environment}</td><td>{s.cloudProvider}</td><td>{s.owner}</td>
                <td>${s.monthlyCost}</td><td><Badge value={s.status} /></td>
                <td><button className="danger" onClick={() => remove(s)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
