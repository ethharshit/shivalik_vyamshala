import { useEffect, useState } from 'react';
import { listBranches, createBranch, updateBranch } from '../services/api';

export default function Branches() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', city: '', address: '', phone: '' });
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    listBranches().then(r => setBranches(r.data.branches)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateBranch(editing, form);
        setMsg('Branch updated');
      } else {
        await createBranch(form);
        setMsg('Branch created');
      }
      setShowForm(false); setEditing(null);
      setForm({ name: '', code: '', city: '', address: '', phone: '' });
      load();
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || 'Failed'));
    }
  };

  const startEdit = (b) => {
    setEditing(b.branch_id);
    setForm({ name: b.name, code: b.code, city: b.city || '', address: b.address || '', phone: b.phone || '' });
    setShowForm(true);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>🏢 Branches</h2>
          <p>{branches.length} branch(es) in the network</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditing(null); setForm({ name: '', code: '', city: '', address: '', phone: '' }); }}>
          {showForm ? 'Cancel' : '➕ Add Branch'}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="card">
          <h3 style={{ marginBottom: 16 }}>{editing ? 'Edit Branch' : 'New Branch'}</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Code (3-letter, e.g. KRS) *</label>
              <input value={form.code} onChange={e => setForm({...form, code: e.target.value.toUpperCase()})} maxLength={5} required disabled={!!editing} />
            </div>
            <div className="form-group">
              <label>City</label>
              <input value={form.city} onChange={e => setForm({...form, city: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
            </div>
          </div>
          <div className="form-group">
            <label>Address</label>
            <textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} rows={2} />
          </div>
          <button type="submit" className="btn btn-primary">Save</button>
        </form>
      )}

      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Code</th><th>Name</th><th>City</th><th>Phone</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {branches.map(b => (
                <tr key={b.branch_id}>
                  <td><strong>{b.code}</strong></td>
                  <td>{b.name}</td>
                  <td>{b.city}</td>
                  <td>{b.phone || '—'}</td>
                  <td><span className={`badge badge-${b.status === 'active' ? 'active' : 'expired'}`}>{b.status}</span></td>
                  <td><button className="btn btn-outline btn-sm" onClick={() => startEdit(b)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
