import { useEffect, useState } from 'react';
import { listPricing, createPlan, updatePlan, priceHistory } from '../services/api';

export default function Pricing() {
  const [plans, setPlans] = useState([]);
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ price: '', plan_name: '', reason: '' });
  const [history, setHistory] = useState(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    listPricing().then(r => setPlans(r.data.plans)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const startEdit = (p) => {
    setEditing(p.plan_id);
    setEditForm({ price: p.price, plan_name: p.plan_name, reason: '' });
    setHistory(null);
  };

  const handleSave = async (originalPrice) => {
    try {
      if (parseFloat(editForm.price) !== parseFloat(originalPrice) && (!editForm.reason || editForm.reason.length < 3)) {
        setMsg('⚠️ Reason required when changing price');
        return;
      }
      const res = await updatePlan(editing, editForm);
      setMsg('✅ ' + res.data.message);
      setEditing(null);
      load();
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || 'Failed'));
    }
  };

  const showHistory = async (id) => {
    const r = await priceHistory(id);
    setHistory({ id, items: r.data.history });
  };

  const grouped = plans.reduce((acc, p) => {
    if (!acc[p.plan_type]) acc[p.plan_type] = [];
    acc[p.plan_type].push(p);
    return acc;
  }, {});

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>💰 Price Management</h2>
          <p>Edit prices. Past payments are <strong>NOT</strong> affected (snapshot system).</p>
        </div>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {loading ? <div className="loading">Loading...</div> :
       Object.entries(grouped).map(([type, items]) => (
        <div key={type} className="card">
          <div className="card-header">
            <div className="card-title" style={{ textTransform: 'capitalize' }}>{type} Plans</div>
          </div>
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead>
                <tr><th>Plan</th><th>Duration</th><th>Price</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {items.map(p => (
                  <tr key={p.plan_id}>
                    {editing === p.plan_id ? (
                      <>
                        <td><input value={editForm.plan_name} onChange={e => setEditForm({...editForm, plan_name: e.target.value})} /></td>
                        <td>{p.duration_days} days</td>
                        <td>
                          <input type="number" value={editForm.price} onChange={e => setEditForm({...editForm, price: e.target.value})} style={{ width: 100 }} />
                          <input placeholder="Reason for change" value={editForm.reason}
                                 onChange={e => setEditForm({...editForm, reason: e.target.value})}
                                 style={{ marginTop: 8, width: '100%' }} />
                        </td>
                        <td>—</td>
                        <td>
                          <button className="btn btn-primary btn-sm" onClick={() => handleSave(p.price)}>Save</button>
                          <button className="btn btn-outline btn-sm" onClick={() => setEditing(null)} style={{ marginLeft: 4 }}>Cancel</button>
                        </td>
                      </>
                    ) : (
                      <>
                        <td><strong>{p.plan_name}</strong></td>
                        <td>{p.duration_days > 0 ? `${p.duration_days} days` : '—'}</td>
                        <td><strong>₹{p.price}</strong></td>
                        <td><span className={`badge badge-${p.is_active ? 'active' : 'expired'}`}>{p.is_active ? 'active' : 'inactive'}</span></td>
                        <td>
                          <button className="btn btn-outline btn-sm" onClick={() => startEdit(p)}>Edit</button>
                          <button className="btn btn-outline btn-sm" onClick={() => showHistory(p.plan_id)} style={{ marginLeft: 4 }}>History</button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {history && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">Price History</div>
            <button className="btn btn-outline btn-sm" onClick={() => setHistory(null)}>Close</button>
          </div>
          {history.items.length === 0 ? <p>No price changes yet</p> : (
            <table>
              <thead><tr><th>Date</th><th>From</th><th>To</th><th>Reason</th><th>Changed By</th></tr></thead>
              <tbody>
                {history.items.map(h => (
                  <tr key={h.id}>
                    <td>{new Date(h.changed_at).toLocaleDateString('en-IN')}</td>
                    <td>₹{h.old_price}</td>
                    <td><strong>₹{h.new_price}</strong></td>
                    <td>{h.reason}</td>
                    <td>{h.changed_by_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
