import { useEffect, useState } from 'react';
import { listEquipment, createEquipment, updateEquipment, logMaintenance, listBranches } from '../services/api';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['cardio', 'strength', 'free_weights', 'accessories', 'other'];

export default function Equipment() {
  const { user } = useAuth();
  const [equipment, setEquipment] = useState([]);
  const [stats, setStats] = useState({ total: 0, working: 0, maintenance: 0, broken: 0 });
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [logFor, setLogFor] = useState(null);
  const [form, setForm] = useState({
    branch_id: user.branch_id || '', name: '', category: 'cardio', serial_number: '',
    purchase_date: '', purchase_price: '', notes: ''
  });
  const [maintForm, setMaintForm] = useState({ type: 'routine', description: '', cost: '', performed_by: '' });
  const [filter, setFilter] = useState({ status: '', category: '' });
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    listEquipment(filter)
      .then(r => { setEquipment(r.data.equipment); setStats(r.data.stats); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    listBranches().then(r => setBranches(r.data.branches));
  }, [filter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createEquipment(form);
      setMsg('✅ Equipment added');
      setShowAdd(false);
      setForm({ branch_id: user.branch_id || '', name: '', category: 'cardio', serial_number: '', purchase_date: '', purchase_price: '', notes: '' });
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const handleStatus = async (id, status) => {
    try {
      await updateEquipment(id, { status });
      load();
    } catch (err) { setMsg('Error'); }
  };

  const handleLog = async (e) => {
    e.preventDefault();
    try {
      await logMaintenance(logFor, maintForm);
      setMsg('✅ Maintenance logged');
      setLogFor(null);
      setMaintForm({ type: 'routine', description: '', cost: '', performed_by: '' });
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>🏋️ Equipment Tracker</h2>
          <p>Inventory and maintenance for {stats.total} equipment items</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '➕ Add Equipment'}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="stats-grid">
        <div className="stat-card"><div className="label">Working</div><div className="value">{stats.working}</div></div>
        <div className="stat-card saffron"><div className="label">Maintenance</div><div className="value">{stats.maintenance}</div></div>
        <div className="stat-card red"><div className="label">Broken</div><div className="value">{stats.broken}</div></div>
        <div className="stat-card gold"><div className="label">Total</div><div className="value">{stats.total}</div></div>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="card">
          <h3 style={{ marginBottom: 16 }}>New Equipment</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required placeholder="Treadmill #1" />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Branch</label>
              <select value={form.branch_id} onChange={e => setForm({...form, branch_id: e.target.value})}>
                <option value="">My Branch</option>
                {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Serial Number</label>
              <input value={form.serial_number} onChange={e => setForm({...form, serial_number: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Purchase Date</label>
              <input type="date" value={form.purchase_date} onChange={e => setForm({...form, purchase_date: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Purchase Price (₹)</label>
              <input type="number" value={form.purchase_price} onChange={e => setForm({...form, purchase_price: e.target.value})} />
            </div>
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={2} />
          </div>
          <button type="submit" className="btn btn-primary">Add Equipment</button>
        </form>
      )}

      <div className="card" style={{ padding: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <select value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})} style={{ maxWidth: 200 }}>
          <option value="">All Statuses</option>
          <option value="working">Working</option>
          <option value="maintenance">Maintenance</option>
          <option value="broken">Broken</option>
          <option value="retired">Retired</option>
        </select>
        <select value={filter.category} onChange={e => setFilter({...filter, category: e.target.value})} style={{ maxWidth: 200 }}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
        </select>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Equipment</th><th>Category</th><th>Branch</th><th>Status</th><th>Last Serviced</th><th></th></tr>
            </thead>
            <tbody>
              {equipment.map(e => (
                <tr key={e.equipment_id}>
                  <td>
                    <strong>{e.name}</strong>
                    {e.serial_number && <><br/><small>SN: {e.serial_number}</small></>}
                  </td>
                  <td><span className="badge badge-pending">{e.category || 'other'}</span></td>
                  <td>{e.branch_name}</td>
                  <td>
                    <span className={`badge badge-${e.status === 'working' ? 'active' : e.status === 'maintenance' ? 'pending' : 'expired'}`}>
                      {e.status}
                    </span>
                  </td>
                  <td>{e.last_serviced ? new Date(e.last_serviced).toLocaleDateString('en-IN') : 'Never'}</td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => setLogFor(e.equipment_id)}>Log Service</button>
                    <select value={e.status} onChange={(ev) => handleStatus(e.equipment_id, ev.target.value)}
                      style={{ marginLeft: 6, padding: '4px 8px', fontSize: 12 }}>
                      <option value="working">Working</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="broken">Broken</option>
                      <option value="retired">Retired</option>
                    </select>
                  </td>
                </tr>
              ))}
              {equipment.length === 0 && <tr><td colSpan={6} className="empty-state"><h3>No equipment yet</h3></td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {logFor && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form onSubmit={handleLog} className="card" style={{ maxWidth: 500, width: '100%', margin: 0 }}>
            <h3 style={{ marginBottom: 16 }}>Log Maintenance</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Type</label>
                <select value={maintForm.type} onChange={e => setMaintForm({...maintForm, type: e.target.value})}>
                  <option value="routine">Routine</option>
                  <option value="repair">Repair</option>
                  <option value="inspection">Inspection</option>
                </select>
              </div>
              <div className="form-group">
                <label>Cost (₹)</label>
                <input type="number" value={maintForm.cost} onChange={e => setMaintForm({...maintForm, cost: e.target.value})} />
              </div>
            </div>
            <div className="form-group">
              <label>Performed By (Vendor/Technician name)</label>
              <input value={maintForm.performed_by} onChange={e => setMaintForm({...maintForm, performed_by: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={maintForm.description} onChange={e => setMaintForm({...maintForm, description: e.target.value})} rows={3} />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">Log</button>
              <button type="button" className="btn btn-outline" onClick={() => setLogFor(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
