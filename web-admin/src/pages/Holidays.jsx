import { useEffect, useState } from 'react';
import { listHolidays, createHoliday, deleteHoliday, listBranches } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Holidays() {
  const { user } = useAuth();
  const [holidays, setHolidays] = useState([]);
  const [branches, setBranches] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ date: '', name: '', description: '', branch_id: '', type: 'closed', notify_members: true });
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const today = new Date();
    const yearStart = `${today.getFullYear()}-01-01`;
    const yearEnd = `${today.getFullYear() + 1}-12-31`;
    listHolidays({ from: yearStart, to: yearEnd })
      .then(r => setHolidays(r.data.holidays))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    listBranches().then(r => setBranches(r.data.branches));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, branch_id: form.branch_id || null };
      await createHoliday(payload);
      setShowAdd(false);
      setForm({ date: '', name: '', description: '', branch_id: '', type: 'closed', notify_members: true });
      setMsg('✅ Holiday added — members will be notified');
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this holiday?')) return;
    try {
      await deleteHoliday(id);
      setMsg('Removed');
      load();
    } catch (err) { setMsg('Error'); }
  };

  // Group by month
  const grouped = holidays.reduce((acc, h) => {
    const month = new Date(h.date).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
    if (!acc[month]) acc[month] = [];
    acc[month].push(h);
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>📅 Holidays & Closures</h2>
          <p>Sundays are auto-rest days. Add other closure dates here. Streak doesn't break on these days.</p>
        </div>
        {user.role === 'admin' && (
          <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
            {showAdd ? 'Cancel' : '➕ Add Holiday'}
          </button>
        )}
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {showAdd && (
        <form onSubmit={handleSubmit} className="card">
          <h3 style={{ marginBottom: 16 }}>New Holiday / Closure</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Date *</label>
              <input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g., Diwali, Holi, Republic Day" required />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                <option value="closed">Fully Closed</option>
                <option value="half_day">Half Day</option>
                <option value="special">Special Hours</option>
              </select>
            </div>
            <div className="form-group">
              <label>Branch (blank = all)</label>
              <select value={form.branch_id} onChange={e => setForm({...form, branch_id: e.target.value})}>
                <option value="">All Branches</option>
                {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Description / Note</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2}
              placeholder="Optional message to display to members" />
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={form.notify_members}
                onChange={e => setForm({...form, notify_members: e.target.checked})}
                style={{ width: 'auto' }} />
              Notify members via WhatsApp/Push
            </label>
          </div>
          <button type="submit" className="btn btn-primary">Add Holiday</button>
        </form>
      )}

      {loading ? <div className="loading">Loading...</div> :
       Object.keys(grouped).length === 0 ? (
        <div className="card empty-state"><h3>No holidays scheduled</h3><p>Add festivals like Diwali, Holi, etc.</p></div>
      ) : Object.entries(grouped).map(([month, items]) => (
        <div key={month} className="card">
          <div className="card-header"><div className="card-title">{month}</div></div>
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead>
                <tr><th>Date</th><th>Day</th><th>Holiday</th><th>Type</th><th>Branch</th><th></th></tr>
              </thead>
              <tbody>
                {items.map(h => (
                  <tr key={h.holiday_id}>
                    <td>{new Date(h.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                    <td>{new Date(h.date).toLocaleDateString('en-IN', { weekday: 'long' })}</td>
                    <td><strong>{h.name}</strong>{h.description && <><br/><small style={{color: 'var(--text-muted)'}}>{h.description}</small></>}</td>
                    <td><span className="badge badge-pending">{h.type}</span></td>
                    <td>{h.branch_name || 'All Branches'}</td>
                    <td>{user.role === 'admin' && <button className="btn btn-outline btn-sm" onClick={() => handleDelete(h.holiday_id)}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
