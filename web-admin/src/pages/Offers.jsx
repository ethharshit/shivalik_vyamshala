import { useEffect, useState } from 'react';
import { listOffers, createOffer, updateOffer, deactivateOffer, listBranches } from '../services/api';

export default function Offers() {
  const [offers, setOffers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: '', description: '', offer_type: 'percent', discount_value: '',
    valid_from: '', valid_till: '', branch_id: '', festival_tag: '',
    show_to: 'all', banner_image_url: ''
  });

  const load = () => {
    setLoading(true);
    listOffers().then(r => setOffers(r.data.offers)).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    listBranches().then(r => setBranches(r.data.branches));
  }, []);

  const resetForm = () => {
    setForm({
      title: '', description: '', offer_type: 'percent', discount_value: '',
      valid_from: '', valid_till: '', branch_id: '', festival_tag: '',
      show_to: 'all', banner_image_url: ''
    });
    setEditing(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        branch_id: form.branch_id || null,
        discount_value: parseFloat(form.discount_value) || null,
      };
      if (editing) {
        await updateOffer(editing, payload);
        setMsg('Offer updated');
      } else {
        await createOffer(payload);
        setMsg('Offer created');
      }
      setShowForm(false);
      resetForm();
      load();
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || 'Failed'));
    }
  };

  const startEdit = (o) => {
    setEditing(o.offer_id);
    setForm({
      title: o.title || '', description: o.description || '',
      offer_type: o.offer_type, discount_value: o.discount_value || '',
      valid_from: o.valid_from?.split('T')[0] || '', valid_till: o.valid_till?.split('T')[0] || '',
      branch_id: o.branch_id || '', festival_tag: o.festival_tag || '',
      show_to: o.show_to || 'all', banner_image_url: o.banner_image_url || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this offer?')) return;
    try {
      await deactivateOffer(id);
      setMsg('Offer deactivated');
      load();
    } catch (err) {
      setMsg('Error');
    }
  };

  const isActive = (o) => {
    const now = new Date();
    return o.is_active && new Date(o.valid_from) <= now && new Date(o.valid_till) >= now;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>🎁 Offers & Discounts</h2>
          <p>{offers.length} offer(s) — manage festival discounts and promotions</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? 'Cancel' : '➕ New Offer'}
        </button>
      </div>

      {msg && <div className="alert alert-info">{msg}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="card">
          <h3 style={{ marginBottom: 16 }}>{editing ? 'Edit Offer' : 'Create Offer'}</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Title *</label>
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required placeholder="Diwali Special 30% Off" />
            </div>
            <div className="form-group">
              <label>Festival Tag</label>
              <input value={form.festival_tag} onChange={e => setForm({...form, festival_tag: e.target.value})} placeholder="Diwali / Holi / New Year" />
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Offer Type *</label>
              <select value={form.offer_type} onChange={e => setForm({...form, offer_type: e.target.value})}>
                <option value="percent">Percent Off (%)</option>
                <option value="flat">Flat Amount (₹)</option>
                <option value="free_days">Free Extra Days</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div className="form-group">
              <label>Discount Value</label>
              <input type="number" step="0.01" value={form.discount_value}
                onChange={e => setForm({...form, discount_value: e.target.value})}
                placeholder="e.g. 30 for 30% off" />
            </div>
            <div className="form-group">
              <label>Branch</label>
              <select value={form.branch_id} onChange={e => setForm({...form, branch_id: e.target.value})}>
                <option value="">All Branches</option>
                {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Show To</label>
              <select value={form.show_to} onChange={e => setForm({...form, show_to: e.target.value})}>
                <option value="all">All Members</option>
                <option value="expired">Expired Only</option>
                <option value="new">New Members Only</option>
                <option value="branch">Branch Only</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Valid From *</label>
              <input type="date" value={form.valid_from} onChange={e => setForm({...form, valid_from: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Valid Till *</label>
              <input type="date" value={form.valid_till} onChange={e => setForm({...form, valid_till: e.target.value})} required />
            </div>
          </div>

          <div className="form-group">
            <label>Banner Image URL (optional)</label>
            <input value={form.banner_image_url} onChange={e => setForm({...form, banner_image_url: e.target.value})}
              placeholder="https://..." />
          </div>

          <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'} Offer</button>
        </form>
      )}

      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Discount</th>
                <th>Branch</th>
                <th>Valid Period</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {offers.map(o => (
                <tr key={o.offer_id}>
                  <td>
                    <strong>{o.title}</strong>
                    {o.festival_tag && <><br /><span style={{fontSize: 11, color: 'var(--saffron)'}}>🎉 {o.festival_tag}</span></>}
                  </td>
                  <td style={{textTransform: 'capitalize'}}>{o.offer_type.replace('_', ' ')}</td>
                  <td><strong>
                    {o.offer_type === 'percent' && `${o.discount_value}%`}
                    {o.offer_type === 'flat' && `₹${o.discount_value}`}
                    {o.offer_type === 'free_days' && `+${o.discount_value} days`}
                    {o.offer_type === 'custom' && (o.discount_value || '—')}
                  </strong></td>
                  <td>{o.branch_name || 'All'}</td>
                  <td style={{fontSize: 12}}>
                    {new Date(o.valid_from).toLocaleDateString('en-IN')}<br />
                    to {new Date(o.valid_till).toLocaleDateString('en-IN')}
                  </td>
                  <td>
                    {isActive(o) ? <span className="badge badge-active">Live</span>
                     : !o.is_active ? <span className="badge badge-expired">Inactive</span>
                     : new Date(o.valid_from) > new Date() ? <span className="badge badge-pending">Upcoming</span>
                     : <span className="badge badge-expired">Expired</span>}
                  </td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => startEdit(o)}>Edit</button>
                    {o.is_active && <button className="btn btn-outline btn-sm" style={{marginLeft: 4, color: 'var(--red)', borderColor: 'var(--red)'}} onClick={() => handleDelete(o.offer_id)}>Disable</button>}
                  </td>
                </tr>
              ))}
              {offers.length === 0 && (
                <tr><td colSpan={7} className="empty-state"><h3>No offers yet</h3><p>Create your first festival offer to attract members!</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
