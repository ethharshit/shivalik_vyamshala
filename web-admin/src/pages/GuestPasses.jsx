import { useEffect, useState } from 'react';
import { listGuestPasses, sellGuestPass, convertGuestPass, listMembers, listPricing } from '../services/api';

export default function GuestPasses() {
  const [passes, setPasses] = useState([]);
  const [stats, setStats] = useState({ sold_today: 0, revenue_today: 0 });
  const [members, setMembers] = useState([]);
  const [guestPlans, setGuestPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSell, setShowSell] = useState(false);
  const [filter, setFilter] = useState('active');
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    guest_name: '', guest_phone: '', pass_type: 'day',
    price_paid: '', payment_mode: 'cash', referred_by: '', notes: ''
  });

  const load = () => {
    setLoading(true);
    listGuestPasses({ status: filter || undefined })
      .then(r => { setPasses(r.data.passes); setStats(r.data.stats); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    listMembers({ status: 'active', limit: 100 }).then(r => setMembers(r.data.members));
    listPricing({ type: 'guest' }).then(r => setGuestPlans(r.data.plans));
  }, [filter]);

  // Auto-fill price when pass type changes
  useEffect(() => {
    const plan = guestPlans.find(p => {
      if (form.pass_type === 'day') return p.duration_days === 1;
      if (form.pass_type === 'weekly') return p.duration_days === 7;
      return false;
    });
    if (plan && !form.price_paid) {
      setForm(f => ({ ...f, price_paid: plan.price }));
    }
  }, [form.pass_type, guestPlans]);

  const handleSell = async (e) => {
    e.preventDefault();
    try {
      const r = await sellGuestPass({
        ...form,
        price_paid: parseFloat(form.price_paid),
        referred_by: form.referred_by ? parseInt(form.referred_by) : null
      });
      setMsg('✅ ' + r.data.message);
      setShowSell(false);
      setForm({ guest_name: '', guest_phone: '', pass_type: 'day', price_paid: '', payment_mode: 'cash', referred_by: '', notes: '' });
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const handleConvert = async (id) => {
    try {
      await convertGuestPass(id);
      setMsg('✅ Marked as converted to member');
      load();
    } catch (err) { setMsg('Error'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>🎟️ Guest Passes</h2>
          <p>Sell day/weekly passes for walk-ins and trial visitors</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowSell(!showSell)}>
          {showSell ? 'Cancel' : '➕ Sell New Pass'}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Sold Today</div>
          <div className="value">{stats.sold_today}</div>
          <div className="sub">guest passes</div>
        </div>
        <div className="stat-card saffron">
          <div className="label">Revenue Today</div>
          <div className="value">₹{stats.revenue_today.toLocaleString('en-IN')}</div>
          <div className="sub">from guest passes</div>
        </div>
        <div className="stat-card gold">
          <div className="label">Total Active</div>
          <div className="value">{passes.filter(p => new Date(p.valid_till) >= new Date()).length}</div>
          <div className="sub">passes still valid</div>
        </div>
        <div className="stat-card">
          <div className="label">Converted</div>
          <div className="value">{passes.filter(p => p.converted_to_member).length}</div>
          <div className="sub">guests → members</div>
        </div>
      </div>

      {showSell && (
        <form onSubmit={handleSell} className="card">
          <h3 style={{ marginBottom: 16 }}>Sell Guest Pass</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Guest Name *</label>
              <input value={form.guest_name} onChange={e => setForm({...form, guest_name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input type="tel" value={form.guest_phone} onChange={e => setForm({...form, guest_phone: e.target.value})} maxLength={10} />
            </div>
            <div className="form-group">
              <label>Pass Type *</label>
              <select value={form.pass_type} onChange={e => setForm({...form, pass_type: e.target.value, price_paid: ''})}>
                <option value="day">Single Day Pass</option>
                <option value="weekly">Weekly Pass</option>
                <option value="trial">Trial Visit</option>
              </select>
            </div>
            <div className="form-group">
              <label>Price (₹) *</label>
              <input type="number" step="0.01" value={form.price_paid}
                onChange={e => setForm({...form, price_paid: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Payment Mode *</label>
              <select value={form.payment_mode} onChange={e => setForm({...form, payment_mode: e.target.value})}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
              </select>
            </div>
            <div className="form-group">
              <label>Referred By (existing member)</label>
              <select value={form.referred_by} onChange={e => setForm({...form, referred_by: e.target.value})}>
                <option value="">None</option>
                {members.map(m => <option key={m.customer_id} value={m.customer_id}>{m.member_code} - {m.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} rows={2} />
          </div>
          <button type="submit" className="btn btn-primary">Sell Pass</button>
        </form>
      )}

      <div className="card" style={{ padding: 12 }}>
        <select value={filter} onChange={e => setFilter(e.target.value)} style={{ maxWidth: 200 }}>
          <option value="">All Passes</option>
          <option value="active">Active Only</option>
          <option value="expired">Expired Only</option>
        </select>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Guest</th><th>Type</th><th>Valid</th><th>Price</th><th>Mode</th><th>Sold By</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {passes.map(p => {
                const isActive = new Date(p.valid_till) >= new Date();
                return (
                  <tr key={p.pass_id}>
                    <td>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                    <td>
                      <strong>{p.guest_name}</strong>
                      {p.guest_phone && <><br /><small>{p.guest_phone}</small></>}
                    </td>
                    <td><span className="badge badge-pending">{p.pass_type}</span></td>
                    <td style={{ fontSize: 12 }}>
                      {new Date(p.valid_from).toLocaleDateString('en-IN')}<br/>
                      to {new Date(p.valid_till).toLocaleDateString('en-IN')}
                    </td>
                    <td><strong>₹{p.price_paid}</strong></td>
                    <td style={{ textTransform: 'capitalize' }}>{p.payment_mode}</td>
                    <td>{p.sold_by_name}</td>
                    <td>
                      {p.converted_to_member ? (
                        <span className="badge badge-active">CONVERTED 🎉</span>
                      ) : isActive ? (
                        <span className="badge badge-active">active</span>
                      ) : (
                        <span className="badge badge-expired">expired</span>
                      )}
                    </td>
                    <td>
                      {!p.converted_to_member && (
                        <button className="btn btn-outline btn-sm" onClick={() => handleConvert(p.pass_id)}>
                          Mark Converted
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {passes.length === 0 && <tr><td colSpan={9} className="empty-state"><h3>No guest passes yet</h3></td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
