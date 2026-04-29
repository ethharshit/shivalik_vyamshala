import { useEffect, useState } from 'react';
import { listLockers, createLocker, assignLocker, releaseLocker, updateLocker, listMembers, listBranches } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Lockers() {
  const { user } = useAuth();
  const [lockers, setLockers] = useState([]);
  const [summary, setSummary] = useState({ total: 0, available: 0, occupied: 0, maintenance: 0 });
  const [members, setMembers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showAssign, setShowAssign] = useState(null);
  const [newForm, setNewForm] = useState({ branch_id: user.branch_id || '', locker_number: '' });
  const [assignForm, setAssignForm] = useState({ customer_id: '', expiry_date: '' });
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    listLockers({ status: filter || undefined })
      .then(r => { setLockers(r.data.lockers); setSummary(r.data.summary); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    listMembers({ status: 'active', limit: 200 }).then(r => setMembers(r.data.members));
    listBranches().then(r => setBranches(r.data.branches));
  }, [filter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createLocker(newForm);
      setShowAdd(false); setNewForm({ branch_id: user.branch_id || '', locker_number: '' });
      setMsg('✅ Locker created');
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      await assignLocker(showAssign, assignForm);
      setShowAssign(null); setAssignForm({ customer_id: '', expiry_date: '' });
      setMsg('✅ Locker assigned');
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const handleRelease = async (id) => {
    if (!confirm('Release this locker?')) return;
    try {
      await releaseLocker(id);
      setMsg('✅ Locker released');
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const handleMaintenance = async (id, current) => {
    const newStatus = current === 'maintenance' ? 'available' : 'maintenance';
    try {
      await updateLocker(id, { status: newStatus });
      load();
    } catch (err) { setMsg('Error'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>🔐 Lockers Management</h2>
          <p>{summary.total} total · {summary.available} available · {summary.occupied} occupied · {summary.maintenance} maintenance</p>
        </div>
        {user.role === 'admin' && (
          <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
            {showAdd ? 'Cancel' : '➕ Add Locker'}
          </button>
        )}
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      <div className="stats-grid">
        <div className="stat-card"><div className="label">Available</div><div className="value">{summary.available}</div></div>
        <div className="stat-card saffron"><div className="label">Occupied</div><div className="value">{summary.occupied}</div></div>
        <div className="stat-card red"><div className="label">Maintenance</div><div className="value">{summary.maintenance}</div></div>
        <div className="stat-card gold"><div className="label">Total</div><div className="value">{summary.total}</div></div>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="card">
          <h3 style={{ marginBottom: 16 }}>New Locker</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Branch *</label>
              <select value={newForm.branch_id} onChange={e => setNewForm({...newForm, branch_id: e.target.value})} required>
                <option value="">Select</option>
                {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Locker Number *</label>
              <input value={newForm.locker_number} onChange={e => setNewForm({...newForm, locker_number: e.target.value})} placeholder="L-001" required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Create</button>
        </form>
      )}

      <div className="card" style={{ padding: 12 }}>
        <select value={filter} onChange={e => setFilter(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All Statuses</option>
          <option value="available">Available</option>
          <option value="occupied">Occupied</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Branch</th><th>Status</th><th>Member</th><th>Assigned</th><th>Expiry</th><th></th>
              </tr>
            </thead>
            <tbody>
              {lockers.map(l => (
                <tr key={l.locker_id}>
                  <td><strong>{l.locker_number}</strong></td>
                  <td>{l.branch_name}</td>
                  <td>
                    <span className={`badge badge-${l.status === 'available' ? 'active' : l.status === 'occupied' ? 'pending' : 'expired'}`}>
                      {l.status}
                    </span>
                  </td>
                  <td>{l.customer_name ? <>{l.customer_name}<br/><small>{l.member_code}</small></> : '—'}</td>
                  <td>{l.assigned_at ? new Date(l.assigned_at).toLocaleDateString('en-IN') : '—'}</td>
                  <td>{l.expiry_date ? new Date(l.expiry_date).toLocaleDateString('en-IN') : '—'}</td>
                  <td>
                    {l.status === 'available' && (
                      <button className="btn btn-primary btn-sm" onClick={() => setShowAssign(l.locker_id)}>Assign</button>
                    )}
                    {l.status === 'occupied' && (
                      <button className="btn btn-outline btn-sm" onClick={() => handleRelease(l.locker_id)}>Release</button>
                    )}
                    <button className="btn btn-outline btn-sm" style={{ marginLeft: 4 }}
                      onClick={() => handleMaintenance(l.locker_id, l.status)}>
                      {l.status === 'maintenance' ? 'Mark OK' : 'Maintenance'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAssign && (
        <div className="card" style={{ position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)', zIndex: 1000, maxWidth: 500, width: '90%' }}>
          <form onSubmit={handleAssign}>
            <h3 style={{ marginBottom: 16 }}>Assign Locker</h3>
            <div className="form-group">
              <label>Member *</label>
              <select value={assignForm.customer_id} onChange={e => setAssignForm({...assignForm, customer_id: e.target.value})} required>
                <option value="">Select member</option>
                {members.map(m => <option key={m.customer_id} value={m.customer_id}>{m.member_code} - {m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Expiry Date (optional)</label>
              <input type="date" value={assignForm.expiry_date} onChange={e => setAssignForm({...assignForm, expiry_date: e.target.value})} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">Assign</button>
              <button type="button" className="btn btn-outline" onClick={() => setShowAssign(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
