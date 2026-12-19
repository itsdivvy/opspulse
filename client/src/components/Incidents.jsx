import { useState } from 'react';
import { api } from '../api';
import useApi from '../hooks/useApi';
import { Badge, Empty, ErrorBox } from './ui';

const empty = { service: '', title: '', severity: 'medium', description: '' };

export default function Incidents() {
  const [filter, setFilter] = useState('');
  const services = useApi('/services');
  const { data, loading, error, reload } = useApi(`/incidents${filter ? `?status=${filter}` : ''}`);
  const [form, setForm] = useState(empty);
  const [formError, setFormError] = useState(null);
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try { await api.post('/incidents', form); setForm(empty); setFormError(null); reload(); }
    catch (err) { setFormError(err); }
  }

  async function changeStatus(id, status) {
    try { await api.put(`/incidents/${id}`, { status }); reload(); } catch (err) { setFormError(err); }
  }

  async function remove(id) {
    try { await api.del(`/incidents/${id}`); reload(); } catch (err) { setFormError(err); }
  }

  return (
    <>
      <form className="panel form" onSubmit={submit}>
        <h3>Report an incident</h3>
        <select name="service" value={form.service} onChange={set}>
          <option value="">Select service…</option>
          {services.data?.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.environment})</option>)}
        </select>
        <input name="title" placeholder="What is broken?" value={form.title} onChange={set} />
        <select name="severity" value={form.severity} onChange={set}>
          <option>low</option><option>medium</option><option>high</option><option>critical</option>
        </select>
        <input name="description" placeholder="Details (optional)" value={form.description} onChange={set} />
        <button>Report incident</button>
        <ErrorBox error={formError} />
      </form>

      <div className="toolbar">
        <label>Status:{' '}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">all</option><option>open</option><option>investigating</option><option>resolved</option>
          </select>
        </label>
      </div>

      <ErrorBox error={error} />
      <Empty loading={loading} items={data} text="No incidents. Nice." />
      {data?.length > 0 && (
        <table>
          <thead><tr><th>Opened</th><th>Service</th><th>Title</th><th>Severity</th><th>Status</th><th /></tr></thead>
          <tbody>
            {data.map((i) => (
              <tr key={i._id}>
                <td>{new Date(i.createdAt).toLocaleString()}</td>
                <td>{i.service?.name}</td><td>{i.title}</td><td><Badge value={i.severity} /></td>
                <td>
                  <select value={i.status} onChange={(e) => changeStatus(i._id, e.target.value)}>
                    <option>open</option><option>investigating</option><option>resolved</option>
                  </select>
                </td>
                <td><button className="danger" onClick={() => remove(i._id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
